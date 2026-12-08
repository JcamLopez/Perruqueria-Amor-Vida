import type { EstadoCita, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { NotFoundError, ReglaNegocioError, ValidationError } from '../errors/index.js';
import type { AccionCitaInput, CrearCitaPublicaInput, ListarCitasQuery } from '../schemas/citas.schema.js';
import type { ResultadoPaginado } from '../types/paginacion.types.js';
import { generarCodigoCita, TRANSICIONES_CITA } from '../utils/citas.js';
import { diaAFecha, diaDeNegocio } from '../utils/promociones.js';
import { mapearCita, mapearCitaCreada, type CitaCompleta } from './mapeos.js';
import { obtenerCatalogo } from './publico.service.js';

export const INCLUIR_CITA = {
  servicios: { orderBy: { id: 'asc' } },
  gestionadoPor: { select: { id: true, nombreCompleto: true } },
} satisfies Prisma.CitaInclude;

const ETIQUETA_ESTADO: Readonly<Record<EstadoCita, string>> = {
  PENDIENTE: 'pendiente',
  CONFIRMADA: 'confirmada',
  ATENDIDA: 'atendida',
  CANCELADA: 'cancelada',
};

async function codigoLibre(): Promise<string> {
  // 31^6 combinaciones: una repetición es muy improbable, pero se verifica.
  for (let intento = 0; intento < 5; intento += 1) {
    const codigo = generarCodigoCita();
    if (!(await prisma.cita.findUnique({ where: { codigo }, select: { id: true } }))) return codigo;
  }
  throw new ReglaNegocioError('No pudimos generar el código de tu solicitud. Inténtalo de nuevo');
}

// Solicitud pública: solo escribe la cita y responde su resumen. Nunca consulta propietarios.
export async function crearCitaPublica({ sitioWeb, servicioIds, paqueteId, ...datos }: CrearCitaPublicaInput) {
  // Mismos ítems y precios (con promoción) que muestra la página pública.
  const catalogo = await obtenerCatalogo();
  const precioDe = (item: { precio: number; promocion: { precioPromocional: number | null } | null }) =>
    item.promocion?.precioPromocional ?? item.precio;

  const servicios = servicioIds.map((id) => catalogo.servicios.find((servicio) => servicio.id === id));
  const paquete = paqueteId === null ? null : catalogo.paquetes.find((item) => item.id === paqueteId);
  if (servicios.some((servicio) => !servicio)) {
    throw new ValidationError('Algún servicio elegido ya no está disponible', [
      { campo: 'servicioIds', mensaje: 'Recarga la página y vuelve a elegir' },
    ]);
  }
  if (paquete === undefined) {
    throw new ValidationError('El paquete elegido ya no está disponible', [
      { campo: 'paqueteId', mensaje: 'Recarga la página y vuelve a elegir' },
    ]);
  }
  const elegidos = servicios.flatMap((servicio) => (servicio ? [servicio] : []));
  const estimado = paquete ? precioDe(paquete) : elegidos.reduce((suma, servicio) => suma + precioDe(servicio), 0);
  const resumenItems = { servicios: elegidos.map((servicio) => servicio.nombre), paquete: paquete?.nombre ?? null };

  // Un bot llenó el campo oculto: se responde igual, pero no se guarda nada.
  if (sitioWeb) {
    return {
      codigo: generarCodigoCita(),
      estado: 'PENDIENTE' as const,
      fechaSolicitada: datos.fechaSolicitada,
      franja: datos.franja,
      nombreMascota: datos.nombreMascota,
      ...resumenItems,
      estimado,
    };
  }

  const cita = await prisma.cita.create({
    data: {
      ...datos,
      codigo: await codigoLibre(),
      fechaSolicitada: diaAFecha(datos.fechaSolicitada),
      paqueteId: paquete?.id ?? null,
      paqueteNombre: paquete?.nombre ?? null,
      estimado,
      servicios: {
        create: elegidos.map((servicio) => ({ servicioId: servicio.id, nombre: servicio.nombre, precio: precioDe(servicio) })),
      },
    },
    include: { servicios: { orderBy: { id: 'asc' } } },
  });
  return mapearCitaCreada(cita);
}

function construirFiltro(consulta: ListarCitasQuery): Prisma.CitaWhereInput {
  const { busqueda, estado, desde, hasta } = consulta;
  return {
    ...(estado ? { estado } : {}),
    ...(desde || hasta
      ? { fechaSolicitada: { ...(desde ? { gte: diaAFecha(desde) } : {}), ...(hasta ? { lte: diaAFecha(hasta) } : {}) } }
      : {}),
    ...(busqueda
      ? {
          OR: [
            { codigo: { contains: busqueda } },
            { nombreCliente: { contains: busqueda } },
            { telefono: { contains: busqueda.replace(/[\s-]+/g, '') } },
            { nombreMascota: { contains: busqueda } },
          ],
        }
      : {}),
  };
}

export async function listarCitas(consulta: ListarCitasQuery): Promise<ResultadoPaginado<ReturnType<typeof mapearCita>>> {
  const filtro = construirFiltro(consulta);
  const { direccion, pagina, porPagina } = consulta;
  const [total, citas] = await prisma.$transaction([
    prisma.cita.count({ where: filtro }),
    prisma.cita.findMany({
      where: filtro,
      include: INCLUIR_CITA,
      orderBy: [{ fechaSolicitada: direccion }, { franja: direccion }, { creadoEn: direccion }],
      skip: (pagina - 1) * porPagina,
      take: porPagina,
    }),
  ]);
  return { datos: citas.map(mapearCita), total, pagina, porPagina };
}

// Para la insignia del menú y el resumen del panel.
export async function obtenerResumen() {
  const hoy = diaAFecha(diaDeNegocio());
  const enUnaSemana = diaAFecha(diaDeNegocio(new Date(Date.now() + 7 * 86_400_000)));
  const activas = { in: ['PENDIENTE', 'CONFIRMADA'] as EstadoCita[] };
  const [pendientes, hoyTotal, proximas] = await Promise.all([
    prisma.cita.count({ where: { estado: 'PENDIENTE' } }),
    prisma.cita.count({ where: { estado: activas, fechaSolicitada: hoy } }),
    prisma.cita.count({ where: { estado: activas, fechaSolicitada: { gt: hoy, lte: enUnaSemana } } }),
  ]);
  return { pendientes, hoy: hoyTotal, proximas };
}

async function obtenerEntidad(id: number): Promise<CitaCompleta> {
  const cita = await prisma.cita.findUnique({ where: { id }, include: INCLUIR_CITA });
  if (!cita) {
    throw new NotFoundError('La cita solicitada no existe');
  }
  return cita;
}

export async function obtenerCita(id: number) {
  return mapearCita(await obtenerEntidad(id));
}

const ESTADO_DESTINO: Readonly<Record<AccionCitaInput['accion'], EstadoCita | null>> = {
  CONFIRMAR: 'CONFIRMADA',
  REPROGRAMAR: null,
  CANCELAR: 'CANCELADA',
  ATENDER: 'ATENDIDA',
  NOTAS: null,
};

export async function aplicarAccion(id: number, datos: AccionCitaInput, usuarioId: number) {
  const actual = await obtenerEntidad(id);
  const permitidos: readonly EstadoCita[] = TRANSICIONES_CITA[datos.accion];
  if (!permitidos.includes(actual.estado)) {
    throw new ReglaNegocioError(`Una cita ${ETIQUETA_ESTADO[actual.estado]} no admite esa acción`);
  }
  const destino = ESTADO_DESTINO[datos.accion];
  const cambios: Prisma.CitaUncheckedUpdateManyInput = {
    gestionadoPorId: usuarioId,
    ...(destino ? { estado: destino } : {}),
    ...(datos.notasInternas !== undefined ? { notasInternas: datos.notasInternas } : {}),
    ...(datos.accion === 'CONFIRMAR' ? { horaConfirmada: datos.horaConfirmada } : {}),
    ...(datos.accion === 'REPROGRAMAR'
      ? { fechaSolicitada: diaAFecha(datos.fechaSolicitada), franja: datos.franja, horaConfirmada: datos.horaConfirmada }
      : {}),
  };
  // Solo se escribe si la cita sigue en el estado que se validó.
  const { count } = await prisma.cita.updateMany({ where: { id, estado: actual.estado }, data: cambios });
  if (count === 0) {
    throw new ReglaNegocioError('La cita cambió mientras la gestionabas. Recarga e inténtalo de nuevo');
  }
  return obtenerCita(id);
}

// Al crear una orden desde la cita: la vincula y la marca atendida, dentro de la transacción de la orden.
export async function vincularOrden(tx: Prisma.TransactionClient, citaId: number, ordenId: number, usuarioId: number) {
  const { count } = await tx.cita.updateMany({
    where: { id: citaId, ordenServicioId: null, estado: { in: ['PENDIENTE', 'CONFIRMADA'] } },
    data: { ordenServicioId: ordenId, estado: 'ATENDIDA', gestionadoPorId: usuarioId },
  });
  if (count === 0) {
    throw new ReglaNegocioError('La cita ya fue atendida, cancelada o tiene una orden. Recarga e inténtalo de nuevo');
  }
}
