import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { ConflictoError, NotFoundError, ReglaNegocioError, ValidationError } from '../errors/index.js';
import type { HistorialQuery } from '../schemas/ordenes.schema.js';
import type {
  BuscarProductosVentaQuery,
  BuscarPropietariosVentaQuery,
  CotizarVentaInput,
  CrearVentaInput,
  ListarVentasQuery,
  OrdenesPendientesQuery,
  ProductoVendidoInput,
} from '../schemas/ventas.schema.js';
import type { ResultadoPaginado } from '../types/paginacion.types.js';
import { calcularAlertas } from '../utils/inventario.js';
import { finDeDiaNegocio, inicioDeDiaNegocio } from '../utils/ordenes.js';
import { calcularDescuento, esAplicable, estaVigente, textoPromocion } from '../utils/promociones.js';
import { calcularTotalesVenta, leerNumeroVenta } from '../utils/ventas.js';
import {
  mapearLineaVenta,
  mapearOrden,
  mapearProductoVendible,
  mapearVenta,
  type LineaVenta,
} from './mapeos.js';
import { INCLUIR_ORDEN } from './ordenes.service.js';

const INCLUIR_VENTA = {
  detalles: { orderBy: { id: 'asc' }, include: { mascota: { select: { id: true, nombre: true } } } },
  propietario: { select: { id: true, nombreCompleto: true, documento: true, telefono: true, activo: true } },
  usuario: { select: { id: true, nombreCompleto: true } },
  ordenes: { select: { id: true }, orderBy: { id: 'asc' } },
} satisfies Prisma.VentaInclude;

const ORDEN_POR_COBRAR = { estado: 'FINALIZADO', ventaId: null } satisfies Prisma.OrdenServicioWhereInput;

const MAXIMO_PROPIETARIOS = 10;
const MAXIMO_PRODUCTOS = 20;
const MAXIMO_ORDENES_PENDIENTES = 50;

type ClienteBd = Prisma.TransactionClient;

function errorDeCampo(campo: string, mensaje: string): ValidationError {
  return new ValidationError(mensaje, [{ campo, mensaje }]);
}

function ordenYaCobrada(id: number): ConflictoError {
  return new ConflictoError(`La orden N.º ${id} ya fue cobrada`, 'ORDEN_YA_COBRADA');
}

function sinExistencias(nombre: string, disponibles?: number): ConflictoError {
  const detalle = disponibles === undefined ? 'Actualiza e inténtalo de nuevo' : `Disponibles: ${disponibles}`;
  return new ConflictoError(`No hay existencias suficientes de «${nombre}». ${detalle}`, 'STOCK_INSUFICIENTE');
}

// ---------------------------------------------------------------------------
// Construcción de la venta (la usan la vista previa y el registro)
// ---------------------------------------------------------------------------

interface LineaNueva extends Omit<LineaVenta, 'mascota'> {
  mascotaId: number | null;
  mascota: { id: number; nombre: string } | null;
}

// Las órdenes se cobran con los precios y descuentos que quedaron congelados en ellas.
async function lineasDeOrdenes(bd: ClienteBd, ordenIds: number[], propietarioId: number | null): Promise<LineaNueva[]> {
  if (ordenIds.length === 0) return [];
  if (propietarioId === null) {
    throw errorDeCampo('propietarioId', 'Una venta con órdenes de servicio debe asociarse a su propietario');
  }
  const ordenes = await bd.ordenServicio.findMany({
    where: { id: { in: ordenIds } },
    include: INCLUIR_ORDEN,
    orderBy: [{ fechaAtencion: 'asc' }, { id: 'asc' }],
  });
  if (ordenes.length !== ordenIds.length) {
    throw errorDeCampo('ordenIds', 'Alguna de las órdenes seleccionadas no existe');
  }
  return ordenes.flatMap((orden) => {
    if (orden.ventaId !== null) throw ordenYaCobrada(orden.id);
    if (orden.estado !== 'FINALIZADO') {
      throw new ConflictoError(`La orden N.º ${orden.id} solo se puede cobrar cuando esté finalizada`, 'ORDEN_NO_COBRABLE');
    }
    if (orden.mascota.propietarioId !== propietarioId) {
      throw new ReglaNegocioError(`La orden N.º ${orden.id} pertenece a otro propietario`);
    }
    return orden.detalles.map((detalle) => ({
      tipoItem: detalle.tipoItem,
      referenciaId: detalle.referenciaId,
      mascotaId: orden.mascotaId,
      mascota: { id: orden.mascota.id, nombre: orden.mascota.nombre },
      descripcionHistorica: detalle.descripcion,
      cantidad: detalle.cantidad,
      precioUnitario: detalle.precioAplicado,
      descuentoAplicado: detalle.descuentoAplicado,
      subtotal: detalle.precioAplicado.times(detalle.cantidad).minus(detalle.descuentoAplicado),
      promocionId: detalle.promocionId,
      promocionDescripcion: detalle.promocionDescripcion,
      incluye: detalle.incluye,
    }));
  });
}

async function lineasDeProductos(bd: ClienteBd, pedidos: ProductoVendidoInput[], instante: Date): Promise<LineaNueva[]> {
  if (pedidos.length === 0) return [];
  const idsPromocion = pedidos.flatMap((pedido) => (pedido.promocionId ? [pedido.promocionId] : []));
  const [productos, promociones] = await Promise.all([
    bd.producto.findMany({ where: { id: { in: pedidos.map((pedido) => pedido.productoId) } } }),
    bd.promocion.findMany({ where: { id: { in: idsPromocion } } }),
  ]);

  return pedidos.map((pedido) => {
    const producto = productos.find((p) => p.id === pedido.productoId);
    if (!producto) {
      throw errorDeCampo('productos', 'Alguno de los productos seleccionados no existe');
    }
    if (!producto.activo) {
      throw new ConflictoError(`El producto «${producto.nombre}» está inactivo y no se puede vender`, 'PRODUCTO_INACTIVO');
    }
    if (calcularAlertas(producto, instante).vencido) {
      throw new ConflictoError(`El producto «${producto.nombre}» está vencido y no se puede vender`, 'PRODUCTO_VENCIDO');
    }
    if (producto.stockActual < pedido.cantidad) {
      throw sinExistencias(producto.nombre, producto.stockActual);
    }

    let descuento = new Prisma.Decimal(0);
    let promocionDescripcion: string | null = null;
    if (pedido.promocionId) {
      const promocion = promociones.find((p) => p.id === pedido.promocionId);
      if (!promocion) {
        throw errorDeCampo('productos', 'La promoción seleccionada no existe');
      }
      if (!esAplicable(promocion, { tipo: 'PRODUCTO', id: producto.id, activo: producto.activo }, instante)) {
        throw new ReglaNegocioError(`La promoción «${promocion.nombre}» no aplica hoy a «${producto.nombre}»`);
      }
      descuento = calcularDescuento(promocion, producto.precioVenta, pedido.cantidad).descuento;
      promocionDescripcion = textoPromocion(promocion);
    }

    return {
      tipoItem: 'PRODUCTO' as const,
      referenciaId: producto.id,
      mascotaId: null,
      mascota: null,
      descripcionHistorica: producto.nombre,
      cantidad: pedido.cantidad,
      precioUnitario: producto.precioVenta,
      descuentoAplicado: descuento,
      subtotal: producto.precioVenta.times(pedido.cantidad).minus(descuento),
      promocionId: pedido.promocionId ?? null,
      promocionDescripcion,
      incluye: null,
    };
  });
}

async function construirVenta(bd: ClienteBd, datos: CotizarVentaInput, instante: Date) {
  const propietarioId = datos.propietarioId ?? null;
  const propietario =
    propietarioId === null
      ? null
      : await bd.propietario.findUnique({
          where: { id: propietarioId },
          select: { id: true, nombreCompleto: true, documento: true, telefono: true, activo: true },
        });
  if (propietarioId !== null && !propietario) {
    throw errorDeCampo('propietarioId', 'El propietario seleccionado no existe');
  }
  // Un propietario inactivo puede ponerse al día con sus órdenes, pero no hacer compras nuevas.
  if (propietario && !propietario.activo && datos.ordenIds.length === 0) {
    throw new ReglaNegocioError(`«${propietario.nombreCompleto}» está inactivo: no se pueden registrar compras a su nombre`);
  }

  const lineas = [
    ...(await lineasDeOrdenes(bd, datos.ordenIds, propietarioId)),
    ...(await lineasDeProductos(bd, datos.productos, instante)),
  ];
  return { propietario, lineas, totales: calcularTotalesVenta(lineas) };
}

export async function cotizarVenta(datos: CotizarVentaInput) {
  const { propietario, lineas, totales } = await construirVenta(prisma, datos, new Date());
  return {
    propietario,
    ordenIds: datos.ordenIds,
    items: lineas.map(mapearLineaVenta),
    subtotal: totales.subtotal.toNumber(),
    descuentoTotal: totales.descuentoTotal.toNumber(),
    total: totales.total.toNumber(),
  };
}

// ---------------------------------------------------------------------------
// Registro
// ---------------------------------------------------------------------------

export async function registrarVenta(datos: CrearVentaInput, usuarioId: number) {
  const ventaId = await prisma.$transaction(async (tx) => {
    const instante = new Date();
    const { propietario, lineas, totales } = await construirVenta(tx, datos, instante);
    if (!totales.total.equals(datos.totalEsperado)) {
      throw new ConflictoError(
        'El total cambió desde la vista previa. Revisa el nuevo valor antes de confirmar',
        'TOTAL_CAMBIADO',
      );
    }

    // Descuento condicional: solo resta si en este instante sigue habiendo existencias.
    // Los productos se bloquean siempre en el mismo orden para evitar interbloqueos.
    const productos = lineas
      .filter((linea) => linea.tipoItem === 'PRODUCTO')
      .sort((a, b) => a.referenciaId - b.referenciaId);
    for (const linea of productos) {
      const { count } = await tx.producto.updateMany({
        where: { id: linea.referenciaId, activo: true, stockActual: { gte: linea.cantidad } },
        data: { stockActual: { decrement: linea.cantidad } },
      });
      if (count === 0) throw sinExistencias(linea.descripcionHistorica);
    }

    const venta = await tx.venta.create({
      data: {
        propietarioId: propietario?.id ?? null,
        usuarioId,
        fechaVenta: instante,
        metodoPago: datos.metodoPago,
        notas: datos.notas ?? null,
        ...totales,
        detalles: { createMany: { data: lineas.map(({ mascota: _mascota, ...linea }) => linea) } },
      },
      select: { id: true },
    });

    // Cada orden se marca solo si nadie la cobró entre tanto.
    for (const id of [...datos.ordenIds].sort((a, b) => a - b)) {
      const { count } = await tx.ordenServicio.updateMany({
        where: { id, ...ORDEN_POR_COBRAR },
        data: { ventaId: venta.id },
      });
      if (count === 0) throw ordenYaCobrada(id);
    }
    return venta.id;
  });
  return obtenerVenta(ventaId);
}

// ---------------------------------------------------------------------------
// Consultas
// ---------------------------------------------------------------------------

function condicionesBusquedaPropietario(texto: string): Prisma.PropietarioWhereInput[] {
  const condiciones: Prisma.PropietarioWhereInput[] = [{ nombreCompleto: { contains: texto } }];
  const documento = texto.replace(/[\s.]+/g, '');
  if (documento !== '') condiciones.push({ documento: { contains: documento } });
  return condiciones;
}

function construirFiltro(consulta: ListarVentasQuery): Prisma.VentaWhereInput {
  const condiciones: Prisma.VentaWhereInput[] = [];
  if (consulta.metodoPago) condiciones.push({ metodoPago: consulta.metodoPago });
  if (consulta.propietarioId) condiciones.push({ propietarioId: consulta.propietarioId });
  if (consulta.cliente) {
    condiciones.push({ propietarioId: consulta.cliente === 'mostrador' ? null : { not: null } });
  }
  if (consulta.desde || consulta.hasta) {
    condiciones.push({
      fechaVenta: {
        gte: consulta.desde ? inicioDeDiaNegocio(consulta.desde) : undefined,
        lte: consulta.hasta ? finDeDiaNegocio(consulta.hasta) : undefined,
      },
    });
  }
  if (consulta.busqueda) {
    const opciones: Prisma.VentaWhereInput[] = [
      { propietario: { OR: condicionesBusquedaPropietario(consulta.busqueda) } },
    ];
    const numero = leerNumeroVenta(consulta.busqueda);
    if (numero !== null) opciones.push({ id: numero });
    condiciones.push({ OR: opciones });
  }
  return { AND: condiciones };
}

async function paginarVentas(
  filtro: Prisma.VentaWhereInput,
  pagina: number,
  porPagina: number,
  direccion: 'asc' | 'desc',
): Promise<ResultadoPaginado<ReturnType<typeof mapearVenta>>> {
  const [total, ventas] = await prisma.$transaction([
    prisma.venta.count({ where: filtro }),
    prisma.venta.findMany({
      where: filtro,
      include: INCLUIR_VENTA,
      orderBy: [{ fechaVenta: direccion }, { id: direccion }],
      skip: (pagina - 1) * porPagina,
      take: porPagina,
    }),
  ]);
  return { datos: ventas.map(mapearVenta), total, pagina, porPagina };
}

export async function listarVentas(consulta: ListarVentasQuery) {
  return paginarVentas(construirFiltro(consulta), consulta.pagina, consulta.porPagina, consulta.direccion);
}

export async function obtenerVenta(id: number) {
  const venta = await prisma.venta.findUnique({ where: { id }, include: INCLUIR_VENTA });
  if (!venta) {
    throw new NotFoundError('La venta solicitada no existe');
  }
  return mapearVenta(venta);
}

// Compras y pagos de un propietario (RF-10).
export async function comprasDePropietario(propietarioId: number, consulta: HistorialQuery) {
  const propietario = await prisma.propietario.findUnique({ where: { id: propietarioId }, select: { id: true } });
  if (!propietario) {
    throw new NotFoundError('El propietario solicitado no existe');
  }
  const [pagina, suma] = await Promise.all([
    paginarVentas({ propietarioId }, consulta.pagina, consulta.porPagina, 'desc'),
    prisma.venta.aggregate({ where: { propietarioId }, _sum: { total: true } }),
  ]);
  return { ...pagina, resumen: { compras: pagina.total, totalPagado: suma._sum.total?.toNumber() ?? 0 } };
}

// ---------------------------------------------------------------------------
// Consultas de apoyo de la caja
// ---------------------------------------------------------------------------

// Propietarios activos, más los inactivos que todavía tengan órdenes por cobrar.
export async function buscarPropietariosParaVenta(consulta: BuscarPropietariosVentaQuery) {
  const conDeuda: Prisma.PropietarioWhereInput = { mascotas: { some: { ordenes: { some: ORDEN_POR_COBRAR } } } };
  const propietarios = await prisma.propietario.findMany({
    where: consulta.propietarioId
      ? { id: consulta.propietarioId }
      : {
          AND: [
            { OR: [{ activo: true }, conDeuda] },
            consulta.busqueda ? { OR: condicionesBusquedaPropietario(consulta.busqueda) } : {},
          ],
        },
    include: { mascotas: { select: { _count: { select: { ordenes: { where: ORDEN_POR_COBRAR } } } } } },
    orderBy: [{ nombreCompleto: 'asc' }, { id: 'asc' }],
    take: MAXIMO_PROPIETARIOS,
  });
  return propietarios.map((p) => ({
    id: p.id,
    nombreCompleto: p.nombreCompleto,
    documento: p.documento,
    activo: p.activo,
    ordenesPorCobrar: p.mascotas.reduce((suma, mascota) => suma + mascota._count.ordenes, 0),
  }));
}

// Productos activos con las promociones que hoy se les pueden aplicar.
export async function buscarProductosParaVenta(consulta: BuscarProductosVentaQuery) {
  const instante = new Date();
  const [productos, promociones] = await Promise.all([
    prisma.producto.findMany({
      where: {
        activo: true,
        ...(consulta.busqueda
          ? { OR: [{ nombre: { contains: consulta.busqueda } }, { categoria: { nombre: { contains: consulta.busqueda } } }] }
          : {}),
      },
      include: { categoria: true },
      orderBy: [{ nombre: 'asc' }, { id: 'asc' }],
      take: MAXIMO_PRODUCTOS,
    }),
    prisma.promocion.findMany({
      where: { activo: true, aplicaA: { in: ['PRODUCTO', 'GENERAL'] } },
      orderBy: [{ nombre: 'asc' }, { id: 'asc' }],
    }),
  ]);
  const vigentes = promociones.filter((promocion) => estaVigente(promocion, instante));
  return productos.map((producto) =>
    mapearProductoVendible(
      producto,
      vigentes.filter((p) => esAplicable(p, { tipo: 'PRODUCTO', id: producto.id, activo: true }, instante)),
    ),
  );
}

// Órdenes finalizadas sin cobrar de un propietario, o una concreta (al llegar desde su detalle).
export async function listarOrdenesPorCobrar(consulta: OrdenesPendientesQuery) {
  if (consulta.ordenId) {
    const orden = await prisma.ordenServicio.findUnique({ where: { id: consulta.ordenId }, include: INCLUIR_ORDEN });
    if (!orden) {
      throw new NotFoundError('La orden solicitada no existe');
    }
    if (orden.ventaId !== null) throw ordenYaCobrada(orden.id);
    if (orden.estado !== 'FINALIZADO') {
      throw new ConflictoError(`La orden N.º ${orden.id} solo se puede cobrar cuando esté finalizada`, 'ORDEN_NO_COBRABLE');
    }
    return [mapearOrden(orden)];
  }
  const ordenes = await prisma.ordenServicio.findMany({
    where: { ...ORDEN_POR_COBRAR, mascota: { propietarioId: consulta.propietarioId } },
    include: INCLUIR_ORDEN,
    orderBy: [{ fechaAtencion: 'asc' }, { id: 'asc' }],
    take: MAXIMO_ORDENES_PENDIENTES,
  });
  return ordenes.map(mapearOrden);
}
