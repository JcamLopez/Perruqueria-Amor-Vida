import { Prisma, type CampanaFidelizacion } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { ConflictoError, NotFoundError, ReglaNegocioError } from '../errors/index.js';
import type {
  ActualizarCampanaInput,
  BuscarPropietariosFidelizacionQuery,
  CrearCampanaInput,
  ListarCampanasQuery,
  ListarRedencionesQuery,
  RedimirInput,
} from '../schemas/fidelizacion.schema.js';
import type { ResultadoPaginado } from '../types/paginacion.types.js';
import {
  calcularAcumulado,
  calcularProgreso,
  estaVigenteCampana,
  tiposDelAlcance,
  ventanaDelPeriodo,
} from '../utils/fidelizacion.js';
import { finDeDiaNegocio, inicioDeDiaNegocio } from '../utils/ordenes.js';
import { diaAFecha, diaDeNegocio, fechaADia } from '../utils/promociones.js';
import { mapearCampana, mapearProgreso } from './mapeos.js';

type CampanaPublica = ReturnType<typeof mapearCampana>;
type ClienteBd = Prisma.TransactionClient;

const CONTAR_REDENCIONES = { _count: { select: { redenciones: true } } } satisfies Prisma.CampanaFidelizacionInclude;

const MAXIMO_PROPIETARIOS = 10;

// ---------------------------------------------------------------------------
// Campañas (RF-15)
// ---------------------------------------------------------------------------

async function obtenerCampanaEntidad(id: number, bd: ClienteBd = prisma) {
  const campana = await bd.campanaFidelizacion.findUnique({ where: { id }, include: CONTAR_REDENCIONES });
  if (!campana) {
    throw new NotFoundError('La campaña solicitada no existe');
  }
  return campana;
}

function filtroEstado(estado: NonNullable<ListarCampanasQuery['estado']>): Prisma.CampanaFidelizacionWhereInput {
  const hoy = diaAFecha(diaDeNegocio());
  switch (estado) {
    case 'pausada':
      return { activo: false };
    case 'programada':
      return { activo: true, fechaInicio: { gt: hoy } };
    case 'finalizada':
      return { activo: true, fechaFin: { lt: hoy } };
    case 'activa':
      return {
        activo: true,
        AND: [
          { OR: [{ fechaInicio: null }, { fechaInicio: { lte: hoy } }] },
          { OR: [{ fechaFin: null }, { fechaFin: { gte: hoy } }] },
        ],
      };
  }
}

function construirFiltro(consulta: ListarCampanasQuery): Prisma.CampanaFidelizacionWhereInput {
  const condiciones: Prisma.CampanaFidelizacionWhereInput[] = [];
  if (consulta.estado) condiciones.push(filtroEstado(consulta.estado));
  if (consulta.tipoMeta) condiciones.push({ tipoMeta: consulta.tipoMeta });
  if (consulta.periodicidad) condiciones.push({ periodicidad: consulta.periodicidad });
  if (consulta.alcance) condiciones.push({ alcance: consulta.alcance });
  if (consulta.visiblePublico !== undefined) condiciones.push({ visiblePublico: consulta.visiblePublico });
  if (consulta.busqueda) {
    condiciones.push({
      OR: [
        { titulo: { contains: consulta.busqueda } },
        { descripcion: { contains: consulta.busqueda } },
        { recompensaDescripcion: { contains: consulta.busqueda } },
      ],
    });
  }
  return { AND: condiciones };
}

export async function listarCampanas(consulta: ListarCampanasQuery): Promise<ResultadoPaginado<CampanaPublica>> {
  const filtro = construirFiltro(consulta);
  const [total, campanas] = await prisma.$transaction([
    prisma.campanaFidelizacion.count({ where: filtro }),
    prisma.campanaFidelizacion.findMany({
      where: filtro,
      include: CONTAR_REDENCIONES,
      orderBy: [{ creadoEn: 'desc' }, { id: 'desc' }],
      skip: (consulta.pagina - 1) * consulta.porPagina,
      take: consulta.porPagina,
    }),
  ]);
  return { datos: campanas.map(mapearCampana), total, pagina: consulta.pagina, porPagina: consulta.porPagina };
}

export async function obtenerCampana(id: number): Promise<CampanaPublica> {
  return mapearCampana(await obtenerCampanaEntidad(id));
}

function datosPersistibles(datos: CrearCampanaInput | ActualizarCampanaInput) {
  return {
    titulo: datos.titulo,
    descripcion: datos.descripcion,
    tipoMeta: datos.tipoMeta,
    valorMeta: datos.valorMeta,
    periodicidad: datos.periodicidad,
    fechaInicio: datos.fechaInicio ? diaAFecha(datos.fechaInicio) : null,
    fechaFin: datos.fechaFin ? diaAFecha(datos.fechaFin) : null,
    alcance: datos.alcance,
    recompensaDescripcion: datos.recompensaDescripcion,
    visiblePublico: datos.visiblePublico,
    activo: datos.activo,
  };
}

export async function crearCampana(datos: CrearCampanaInput): Promise<CampanaPublica> {
  return mapearCampana(await prisma.campanaFidelizacion.create({ data: datosPersistibles(datos), include: CONTAR_REDENCIONES }));
}

// Con premios ya entregados, lo que define cómo se calcula la meta no puede cambiar.
function camposBloqueados(actual: CampanaFidelizacion, datos: ActualizarCampanaInput): string[] {
  const dia = (fecha: Date | null) => (fecha ? fechaADia(fecha) : null);
  const cambios: Array<[string, boolean]> = [
    ['el tipo de meta', actual.tipoMeta !== datos.tipoMeta],
    ['el valor de la meta', !actual.valorMeta.equals(datos.valorMeta)],
    ['la periodicidad', actual.periodicidad !== datos.periodicidad],
    ['el alcance', actual.alcance !== datos.alcance],
    ['las fechas', dia(actual.fechaInicio) !== (datos.fechaInicio ?? null) || dia(actual.fechaFin) !== (datos.fechaFin ?? null)],
  ];
  return cambios.filter(([, cambio]) => cambio).map(([campo]) => campo);
}

export async function actualizarCampana(id: number, datos: ActualizarCampanaInput): Promise<CampanaPublica> {
  const actual = await obtenerCampanaEntidad(id);
  if (actual._count.redenciones > 0) {
    const bloqueados = camposBloqueados(actual, datos);
    if (bloqueados.length > 0) {
      throw new ReglaNegocioError(
        `Esta campaña ya tiene premios entregados: no se puede cambiar ${bloqueados.join(', ')}. Crea una campaña nueva en su lugar`,
      );
    }
  }
  return mapearCampana(
    await prisma.campanaFidelizacion.update({ where: { id }, data: datosPersistibles(datos), include: CONTAR_REDENCIONES }),
  );
}

// Borrado lógico: pausar o reactivar.
export async function cambiarEstadoCampana(id: number, activo: boolean): Promise<CampanaPublica> {
  await obtenerCampanaEntidad(id);
  return mapearCampana(await prisma.campanaFidelizacion.update({ where: { id }, data: { activo }, include: CONTAR_REDENCIONES }));
}

// ---------------------------------------------------------------------------
// Progreso (RF-16)
// ---------------------------------------------------------------------------

// Progreso del propietario en cada campaña activa y vigente, solo con las compras de su periodo actual.
// Reutilizable por el consultor público: `soloPublicas` limita a las campañas visibles.
export async function calcularProgresoDePropietario(
  propietarioId: number,
  opciones: { instante?: Date; soloPublicas?: boolean; bd?: ClienteBd } = {},
) {
  const { instante = new Date(), soloPublicas = false, bd = prisma } = opciones;
  const candidatas = await bd.campanaFidelizacion.findMany({
    where: { activo: true, ...(soloPublicas ? { visiblePublico: true } : {}) },
    orderBy: [{ creadoEn: 'asc' }, { id: 'asc' }],
  });
  const campanas = candidatas.filter((campana) => estaVigenteCampana(campana, instante));
  if (campanas.length === 0) return [];

  const redenciones = await bd.redencionFidelizacion.findMany({
    where: { propietarioId, campanaId: { in: campanas.map((campana) => campana.id) } },
    select: { campanaId: true, periodoClave: true },
  });

  return Promise.all(
    campanas.map(async (campana) => {
      const ventana = ventanaDelPeriodo(campana, instante);
      const lineas = await bd.ventaDetalle.findMany({
        where: {
          tipoItem: { in: tiposDelAlcance(campana.alcance) },
          venta: { propietarioId, fechaVenta: { gte: ventana.desde, lte: ventana.hasta } },
        },
        select: { ventaId: true, tipoItem: true, subtotal: true },
      });
      const propias = redenciones.filter((r) => r.campanaId === campana.id);
      const redimidos =
        ventana.periodoClave === null
          ? propias.length
          : propias.filter((r) => r.periodoClave === ventana.periodoClave).length;
      const progreso = calcularProgreso({
        periodicidad: campana.periodicidad,
        periodoClave: ventana.periodoClave,
        valorMeta: campana.valorMeta,
        acumulado: calcularAcumulado(lineas, campana.tipoMeta, campana.alcance),
        redimidos,
      });
      return { campana, progreso, ventana };
    }),
  );
}

async function exigirPropietario(propietarioId: number, bd: ClienteBd = prisma) {
  const propietario = await bd.propietario.findUnique({
    where: { id: propietarioId },
    select: { id: true, nombreCompleto: true, documento: true, activo: true },
  });
  if (!propietario) {
    throw new NotFoundError('El propietario solicitado no existe');
  }
  return propietario;
}

export async function obtenerProgreso(propietarioId: number, soloPendientes: boolean) {
  const propietario = await exigirPropietario(propietarioId);
  const resultados = await calcularProgresoDePropietario(propietarioId);
  const campanas = resultados
    .filter(({ progreso }) => !soloPendientes || progreso.estado === 'META_ALCANZADA')
    .map(({ campana, progreso, ventana }) => mapearProgreso(campana, progreso, ventana));
  return { propietario, campanas };
}

export async function buscarPropietarios(consulta: BuscarPropietariosFidelizacionQuery) {
  const documento = consulta.busqueda?.replace(/[\s.]+/g, '');
  const propietarios = await prisma.propietario.findMany({
    where: consulta.propietarioId
      ? { id: consulta.propietarioId }
      : consulta.busqueda
        ? {
            OR: [
              { nombreCompleto: { contains: consulta.busqueda } },
              ...(documento ? [{ documento: { contains: documento } }] : []),
            ],
          }
        : {},
    select: { id: true, nombreCompleto: true, documento: true, activo: true },
    orderBy: [{ nombreCompleto: 'asc' }, { id: 'asc' }],
    take: MAXIMO_PROPIETARIOS,
  });
  return propietarios;
}

// ---------------------------------------------------------------------------
// Redenciones
// ---------------------------------------------------------------------------

const INCLUIR_REDENCION = {
  campana: { select: { id: true, titulo: true, recompensaDescripcion: true } },
  propietario: { select: { id: true, nombreCompleto: true, documento: true } },
  entregadoPor: { select: { id: true, nombreCompleto: true } },
} satisfies Prisma.RedencionFidelizacionInclude;

function mapearRedencion(
  redencion: Prisma.RedencionFidelizacionGetPayload<{ include: typeof INCLUIR_REDENCION }>,
) {
  return {
    id: redencion.id,
    fechaRedencion: redencion.fechaRedencion,
    periodoClave: redencion.periodoClave,
    campana: {
      id: redencion.campana.id,
      titulo: redencion.campana.titulo,
      recompensa: redencion.campana.recompensaDescripcion,
    },
    propietario: redencion.propietario,
    entregadoPor: redencion.entregadoPor,
  };
}

// Recalcula todo en el servidor y registra la entrega en una sola transacción.
export async function redimirPremio(datos: RedimirInput, usuarioId: number) {
  const redencion = await prisma.$transaction(async (tx) => {
    const campana = await obtenerCampanaEntidad(datos.campanaId, tx);
    await exigirPropietario(datos.propietarioId, tx);
    if (!estaVigenteCampana(campana)) {
      throw new ReglaNegocioError(`La campaña «${campana.titulo}» no está vigente: no se pueden entregar premios`);
    }
    const resultado = (await calcularProgresoDePropietario(datos.propietarioId, { bd: tx })).find(
      ({ campana: otra }) => otra.id === campana.id,
    );
    const progreso = resultado?.progreso;
    if (!progreso) {
      throw new ReglaNegocioError(`La campaña «${campana.titulo}» no está vigente: no se pueden entregar premios`);
    }
    if (progreso.estado === 'REDIMIDO') {
      throw new ConflictoError('Este premio ya se entregó en el periodo actual', 'PREMIO_YA_REDIMIDO');
    }
    if (progreso.estado !== 'META_ALCANZADA') {
      throw new ConflictoError(
        'El cliente todavía no alcanza la meta de esta campaña en el periodo actual',
        'META_NO_ALCANZADA',
      );
    }
    return tx.redencionFidelizacion.create({
      data: {
        campanaId: campana.id,
        propietarioId: datos.propietarioId,
        periodoClave: progreso.periodoClave,
        entregadoPorId: usuarioId,
      },
      include: INCLUIR_REDENCION,
    });
  });
  return mapearRedencion(redencion);
}

export async function listarRedenciones(consulta: ListarRedencionesQuery): Promise<ResultadoPaginado<ReturnType<typeof mapearRedencion>>> {
  const filtro: Prisma.RedencionFidelizacionWhereInput = {
    ...(consulta.campanaId ? { campanaId: consulta.campanaId } : {}),
    ...(consulta.propietarioId ? { propietarioId: consulta.propietarioId } : {}),
    ...(consulta.desde || consulta.hasta
      ? {
          fechaRedencion: {
            gte: consulta.desde ? inicioDeDiaNegocio(consulta.desde) : undefined,
            lte: consulta.hasta ? finDeDiaNegocio(consulta.hasta) : undefined,
          },
        }
      : {}),
  };
  const [total, redenciones] = await prisma.$transaction([
    prisma.redencionFidelizacion.count({ where: filtro }),
    prisma.redencionFidelizacion.findMany({
      where: filtro,
      include: INCLUIR_REDENCION,
      orderBy: [{ fechaRedencion: 'desc' }, { id: 'desc' }],
      skip: (consulta.pagina - 1) * consulta.porPagina,
      take: consulta.porPagina,
    }),
  ]);
  return { datos: redenciones.map(mapearRedencion), total, pagina: consulta.pagina, porPagina: consulta.porPagina };
}
