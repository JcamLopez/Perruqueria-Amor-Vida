import { Prisma, type EstadoOrden, type OrdenDetalle, type TipoItemOrden } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { ConflictoError, NotFoundError, ReglaNegocioError, ValidationError } from '../errors/index.js';
import type {
  ActualizarOrdenInput,
  BuscarMascotasOrdenQuery,
  CatalogoOrdenQuery,
  CotizarOrdenInput,
  CrearOrdenInput,
  HistorialQuery,
  ItemOrdenInput,
  ListarOrdenesQuery,
} from '../schemas/ordenes.schema.js';
import type { ResultadoPaginado } from '../types/paginacion.types.js';
import {
  calcularTotales,
  detectarCobrosDuplicados,
  esEditable,
  finDeDiaNegocio,
  inicioDeDiaNegocio,
  leerIncluidos,
  puedeTransicionar,
} from '../utils/ordenes.js';
import { calcularDescuento, esAplicable, estaVigente, fechaADia } from '../utils/promociones.js';
import { mapearLineaOrden, mapearMascotaOrden, mapearOrden, mapearTotales, type LineaOrden } from './mapeos.js';

type OrdenPublica = ReturnType<typeof mapearOrden>;

const INCLUIR_ORDEN = {
  detalles: { orderBy: { id: 'asc' } },
  usuario: { select: { id: true, nombreCompleto: true } },
  mascota: { include: { propietario: true } },
} satisfies Prisma.OrdenServicioInclude;

const ETIQUETA_ESTADO: Readonly<Record<EstadoOrden, string>> = {
  PENDIENTE: 'Pendiente',
  EN_PROCESO: 'En proceso',
  FINALIZADO: 'Finalizado',
  CANCELADO: 'Cancelado',
};

const MAXIMO_MASCOTAS_BUSQUEDA = 10;

async function obtenerOrdenEntidad(id: number) {
  const orden = await prisma.ordenServicio.findUnique({ where: { id }, include: INCLUIR_ORDEN });
  if (!orden) {
    throw new NotFoundError('La orden solicitada no existe');
  }
  return orden;
}

function errorDeItems(mensaje: string): ValidationError {
  return new ValidationError(mensaje, [{ campo: 'items', mensaje }]);
}

// ---------------------------------------------------------------------------
// Construcción de líneas (precios, promociones y cobros duplicados)
// ---------------------------------------------------------------------------

interface ItemCatalogo {
  nombre: string;
  precio: Prisma.Decimal;
  activo: boolean;
  servicios: Array<{ id: number; nombre: string }>;
}

const claveItem = (tipo: TipoItemOrden, id: number) => `${tipo}:${id}`;

async function cargarCatalogo(items: ItemOrdenInput[]): Promise<Map<string, ItemCatalogo>> {
  const idsDe = (tipo: TipoItemOrden) => items.filter((item) => item.tipo === tipo).map((item) => item.id);
  const [servicios, paquetes] = await Promise.all([
    prisma.servicio.findMany({ where: { id: { in: idsDe('SERVICIO') } } }),
    prisma.paquete.findMany({
      where: { id: { in: idsDe('PAQUETE') } },
      include: { servicios: { include: { servicio: true }, orderBy: { servicio: { nombre: 'asc' } } } },
    }),
  ]);
  return new Map<string, ItemCatalogo>([
    ...servicios.map((s): [string, ItemCatalogo] => [claveItem('SERVICIO', s.id), { ...s, servicios: [] }]),
    ...paquetes.map((p): [string, ItemCatalogo] => [
      claveItem('PAQUETE', p.id),
      { ...p, servicios: p.servicios.map(({ servicio }) => ({ id: servicio.id, nombre: servicio.nombre })) },
    ]),
  ]);
}

function textoPromocion(promocion: { nombre: string; tipoDescuento: string; valor: Prisma.Decimal }): string {
  const beneficio =
    promocion.tipoDescuento === 'DOS_POR_UNO'
      ? '2x1'
      : promocion.tipoDescuento === 'PORCENTAJE'
        ? `${promocion.valor.toNumber()} %`
        : `precio fijo ${promocion.valor.toNumber()}`;
  return `${promocion.nombre} (${beneficio})`;
}

interface ContextoLineas {
  fechaAtencion: Date;
  // Líneas ya guardadas de la orden que se edita (vacío al crear).
  existentes: OrdenDetalle[];
  cambioFecha: boolean;
}

async function construirLineas(items: ItemOrdenInput[], contexto: ContextoLineas): Promise<LineaOrden[]> {
  const catalogo = await cargarCatalogo(items);
  const existentes = new Map(contexto.existentes.map((d) => [claveItem(d.tipoItem, d.referenciaId), d]));
  const idsPromocion = items.flatMap((item) => (item.promocionId ? [item.promocionId] : []));
  const promociones = new Map(
    (await prisma.promocion.findMany({ where: { id: { in: idsPromocion } } })).map((p) => [p.id, p]),
  );

  const resueltos = items.map((item) => {
    const clave = claveItem(item.tipo, item.id);
    const actual = catalogo.get(clave);
    const previa = existentes.get(clave);
    const tipo = item.tipo === 'SERVICIO' ? 'servicio' : 'paquete';
    if (!actual) {
      throw errorDeItems(`Alguno de los ${tipo}s seleccionados no existe`);
    }
    // Una línea ya registrada se conserva aunque el ítem se haya desactivado después.
    if (!previa && !actual.activo) {
      throw new ReglaNegocioError(`El ${tipo} «${actual.nombre}» está inactivo y no se puede agregar`);
    }
    // Un paquete ya registrado incluye lo que traía ese día, aunque luego se haya editado.
    const servicios = previa ? leerIncluidos(previa.incluye) : actual.servicios;
    return { item, actual, previa, servicios };
  });

  const duplicados = detectarCobrosDuplicados(
    resueltos.map(({ item, actual, previa, servicios }) => ({
      tipo: item.tipo,
      id: item.id,
      nombre: previa ? previa.descripcion : actual.nombre,
      servicios,
    })),
  );
  if (duplicados.length > 0) {
    throw new ConflictoError(
      duplicados.join('. '),
      'COBRO_DUPLICADO',
      duplicados.map((mensaje) => ({ campo: 'items', mensaje })),
    );
  }

  return resueltos.map(({ item, actual, previa, servicios }) => {
    const promocionId = item.promocionId ?? null;
    const precioAplicado = previa ? previa.precioAplicado : actual.precio;
    const base = {
      tipoItem: item.tipo,
      referenciaId: item.id,
      descripcion: previa ? previa.descripcion : actual.nombre,
      incluye: item.tipo === 'PAQUETE' ? JSON.stringify(servicios) : null,
      cantidad: item.cantidad,
      precioAplicado,
    };

    // Sin cambios en cantidad, promoción ni fecha, el descuento congelado se respeta.
    if (previa && !contexto.cambioFecha && previa.cantidad === item.cantidad && previa.promocionId === promocionId) {
      return {
        ...base,
        promocionId,
        promocionDescripcion: previa.promocionDescripcion,
        descuentoAplicado: previa.descuentoAplicado,
      };
    }
    if (promocionId === null) {
      return { ...base, promocionId, promocionDescripcion: null, descuentoAplicado: new Prisma.Decimal(0) };
    }

    const promocion = promociones.get(promocionId);
    if (!promocion) {
      throw errorDeItems('La promoción seleccionada no existe');
    }
    const objetivo = { tipo: item.tipo, id: item.id, activo: actual.activo };
    if (!esAplicable(promocion, objetivo, contexto.fechaAtencion)) {
      throw new ReglaNegocioError(
        `La promoción «${promocion.nombre}» no aplica a «${base.descripcion}» en la fecha de la atención`,
      );
    }
    return {
      ...base,
      promocionId,
      promocionDescripcion: textoPromocion(promocion),
      descuentoAplicado: calcularDescuento(promocion, precioAplicado, item.cantidad).descuento,
    };
  });
}

// ---------------------------------------------------------------------------
// Consultas
// ---------------------------------------------------------------------------

function construirFiltro(consulta: ListarOrdenesQuery): Prisma.OrdenServicioWhereInput {
  const filtro: Prisma.OrdenServicioWhereInput = {};
  if (consulta.estado) filtro.estado = consulta.estado;
  if (consulta.mascotaId) filtro.mascotaId = consulta.mascotaId;
  if (consulta.desde || consulta.hasta) {
    filtro.fechaAtencion = {
      gte: consulta.desde ? inicioDeDiaNegocio(consulta.desde) : undefined,
      lte: consulta.hasta ? finDeDiaNegocio(consulta.hasta) : undefined,
    };
  }
  const mascota: Prisma.MascotaWhereInput = {};
  if (consulta.propietarioId) mascota.propietarioId = consulta.propietarioId;
  if (consulta.busqueda) mascota.OR = condicionesBusquedaMascota(consulta.busqueda);
  if (Object.keys(mascota).length > 0) filtro.mascota = mascota;
  return filtro;
}

function condicionesBusquedaMascota(texto: string): Prisma.MascotaWhereInput[] {
  const condiciones: Prisma.MascotaWhereInput[] = [
    { nombre: { contains: texto } },
    { propietario: { nombreCompleto: { contains: texto } } },
  ];
  const documento = texto.replace(/[\s.]+/g, '');
  if (documento !== '') condiciones.push({ propietario: { documento: { contains: documento } } });
  return condiciones;
}

async function paginarOrdenes(
  filtro: Prisma.OrdenServicioWhereInput,
  pagina: number,
  porPagina: number,
  direccion: 'asc' | 'desc',
): Promise<ResultadoPaginado<OrdenPublica>> {
  const [total, ordenes] = await prisma.$transaction([
    prisma.ordenServicio.count({ where: filtro }),
    prisma.ordenServicio.findMany({
      where: filtro,
      include: INCLUIR_ORDEN,
      orderBy: [{ fechaAtencion: direccion }, { id: direccion }],
      skip: (pagina - 1) * porPagina,
      take: porPagina,
    }),
  ]);
  return { datos: ordenes.map(mapearOrden), total, pagina, porPagina };
}

export async function listarOrdenes(consulta: ListarOrdenesQuery) {
  return paginarOrdenes(construirFiltro(consulta), consulta.pagina, consulta.porPagina, consulta.direccion);
}

export async function obtenerOrden(id: number): Promise<OrdenPublica> {
  return mapearOrden(await obtenerOrdenEntidad(id));
}

// Mascotas activas para armar una orden (o una concreta por su id).
export async function buscarMascotasParaOrden(consulta: BuscarMascotasOrdenQuery) {
  const mascotas = await prisma.mascota.findMany({
    where: consulta.mascotaId
      ? { id: consulta.mascotaId }
      : { activo: true, ...(consulta.busqueda ? { OR: condicionesBusquedaMascota(consulta.busqueda) } : {}) },
    include: { propietario: true },
    orderBy: [{ nombre: 'asc' }, { id: 'asc' }],
    take: MAXIMO_MASCOTAS_BUSQUEDA,
  });
  return mascotas.map(mapearMascotaOrden);
}

// Servicios y paquetes activos, y promociones vigentes en la fecha de atención.
export async function obtenerCatalogoParaOrden(consulta: CatalogoOrdenQuery) {
  const fecha = consulta.fechaAtencion ?? new Date();
  const orderBy = [{ nombre: 'asc' as const }, { id: 'asc' as const }];
  const [servicios, paquetes, promociones] = await Promise.all([
    prisma.servicio.findMany({ where: { activo: true }, orderBy }),
    prisma.paquete.findMany({
      where: { activo: true },
      orderBy,
      include: { servicios: { include: { servicio: true }, orderBy: { servicio: { nombre: 'asc' } } } },
    }),
    prisma.promocion.findMany({ where: { activo: true, aplicaA: { not: 'PRODUCTO' } }, orderBy }),
  ]);
  return {
    servicios: servicios.map((s) => ({ id: s.id, nombre: s.nombre, precio: s.precio.toNumber() })),
    paquetes: paquetes.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      precio: p.precio.toNumber(),
      servicios: p.servicios.map(({ servicio }) => ({ id: servicio.id, nombre: servicio.nombre })),
    })),
    promociones: promociones
      .filter((promocion) => estaVigente(promocion, fecha))
      .map((p) => ({
        id: p.id,
        nombre: p.nombre,
        tipoDescuento: p.tipoDescuento,
        valor: p.tipoDescuento === 'DOS_POR_UNO' ? null : p.valor.toNumber(),
        aplicaA: p.aplicaA,
        referenciaId: p.referenciaId,
        fechaFin: p.fechaFin ? fechaADia(p.fechaFin) : null,
      })),
  };
}

// ---------------------------------------------------------------------------
// Escritura
// ---------------------------------------------------------------------------

export async function cotizarOrden(datos: CotizarOrdenInput) {
  const orden = datos.ordenId ? await obtenerOrdenEntidad(datos.ordenId) : null;
  const fechaAtencion = datos.fechaAtencion ?? orden?.fechaAtencion ?? new Date();
  const lineas = await construirLineas(datos.items, {
    fechaAtencion,
    existentes: orden?.detalles ?? [],
    cambioFecha: orden !== null && fechaAtencion.getTime() !== orden.fechaAtencion.getTime(),
  });
  return { items: lineas.map(mapearLineaOrden), ...mapearTotales(lineas) };
}

export async function crearOrden(datos: CrearOrdenInput, usuarioId: number): Promise<OrdenPublica> {
  const mascota = await prisma.mascota.findUnique({
    where: { id: datos.mascotaId },
    select: { nombre: true, activo: true },
  });
  if (!mascota) {
    const mensaje = 'La mascota seleccionada no existe';
    throw new ValidationError(mensaje, [{ campo: 'mascotaId', mensaje }]);
  }
  if (!mascota.activo) {
    throw new ReglaNegocioError(`No puedes crear órdenes para «${mascota.nombre}» porque está inactiva`);
  }

  const fechaAtencion = datos.fechaAtencion ?? new Date();
  const lineas = await construirLineas(datos.items, { fechaAtencion, existentes: [], cambioFecha: false });
  // La escritura anidada guarda la orden y sus líneas en una sola transacción.
  const orden = await prisma.ordenServicio.create({
    data: {
      mascotaId: datos.mascotaId,
      usuarioId,
      fechaAtencion,
      observaciones: datos.observaciones ?? null,
      detalles: { create: lineas },
    },
    include: INCLUIR_ORDEN,
  });
  return mapearOrden(orden);
}

const MENSAJE_CAMBIO_CONCURRENTE = 'La orden cambió mientras la editabas. Recarga e inténtalo de nuevo';

export async function actualizarOrden(id: number, datos: ActualizarOrdenInput): Promise<OrdenPublica> {
  const actual = await obtenerOrdenEntidad(id);
  if (!esEditable(actual.estado) || actual.ventaId !== null) {
    throw new ReglaNegocioError(`Una orden en estado ${ETIQUETA_ESTADO[actual.estado]} no se puede editar`);
  }
  const fechaAtencion = datos.fechaAtencion ?? actual.fechaAtencion;
  const lineas = await construirLineas(datos.items, {
    fechaAtencion,
    existentes: actual.detalles,
    cambioFecha: fechaAtencion.getTime() !== actual.fechaAtencion.getTime(),
  });

  await prisma.$transaction(async (tx) => {
    // Solo se escribe si la orden sigue en el estado que se validó.
    const { count } = await tx.ordenServicio.updateMany({
      where: { id, estado: actual.estado, ventaId: null },
      data: { fechaAtencion, observaciones: datos.observaciones ?? null },
    });
    if (count === 0) {
      throw new ConflictoError(MENSAJE_CAMBIO_CONCURRENTE);
    }
    await tx.ordenDetalle.deleteMany({ where: { ordenId: id } });
    await tx.ordenDetalle.createMany({ data: lineas.map((linea) => ({ ...linea, ordenId: id })) });
  });
  return obtenerOrden(id);
}

export async function cambiarEstadoOrden(id: number, estado: EstadoOrden): Promise<OrdenPublica> {
  const actual = await obtenerOrdenEntidad(id);
  if (!puedeTransicionar(actual.estado, estado)) {
    throw new ReglaNegocioError(
      `No se puede pasar una orden de ${ETIQUETA_ESTADO[actual.estado]} a ${ETIQUETA_ESTADO[estado]}`,
    );
  }
  if (estado === 'EN_PROCESO' && !actual.mascota.activo) {
    throw new ReglaNegocioError(`No puedes iniciar la atención porque «${actual.mascota.nombre}» está inactiva`);
  }
  // La falta de consentimiento advierte en el panel, pero no bloquea (RF-09).
  const { count } = await prisma.ordenServicio.updateMany({
    where: { id, estado: actual.estado },
    data: { estado },
  });
  if (count === 0) {
    throw new ConflictoError(MENSAJE_CAMBIO_CONCURRENTE);
  }
  return obtenerOrden(id);
}

// ---------------------------------------------------------------------------
// Historial (RF-10)
// ---------------------------------------------------------------------------

// Cronológico, de lo más reciente a lo más antiguo. Solo las órdenes finalizadas suman valor.
async function historial(filtro: Prisma.OrdenServicioWhereInput, consulta: HistorialQuery) {
  const [pagina, lineasFinalizadas, finalizadas] = await Promise.all([
    paginarOrdenes(filtro, consulta.pagina, consulta.porPagina, 'desc'),
    prisma.ordenDetalle.findMany({
      where: { orden: { ...filtro, estado: 'FINALIZADO' } },
      select: { precioAplicado: true, cantidad: true, descuentoAplicado: true },
    }),
    prisma.ordenServicio.count({ where: { ...filtro, estado: 'FINALIZADO' } }),
  ]);
  return {
    ...pagina,
    resumen: { finalizadas, valorFinalizadas: calcularTotales(lineasFinalizadas).total.toNumber() },
  };
}

export async function historialDeMascota(mascotaId: number, consulta: HistorialQuery) {
  const mascota = await prisma.mascota.findUnique({ where: { id: mascotaId }, select: { id: true } });
  if (!mascota) {
    throw new NotFoundError('La mascota solicitada no existe');
  }
  return historial({ mascotaId }, consulta);
}

export async function historialDePropietario(propietarioId: number, consulta: HistorialQuery) {
  const propietario = await prisma.propietario.findUnique({ where: { id: propietarioId }, select: { id: true } });
  if (!propietario) {
    throw new NotFoundError('El propietario solicitado no existe');
  }
  return historial({ mascota: { propietarioId } }, consulta);
}
