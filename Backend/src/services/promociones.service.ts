import type { Prisma, Promocion } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { NotFoundError, ReglaNegocioError, ValidationError } from '../errors/index.js';
import type {
  ActualizarPromocionInput,
  CrearPromocionInput,
  ListarPromocionesQuery,
} from '../schemas/promociones.schema.js';
import type { ResultadoPaginado } from '../types/paginacion.types.js';
import { calcularDescuento, diaAFecha, diaDeNegocio } from '../utils/promociones.js';
import { mapearPromocion, type ItemPromocion } from './mapeos.js';

type PromocionPublica = ReturnType<typeof mapearPromocion>;
type AlcanceConItem = Exclude<Promocion['aplicaA'], 'GENERAL'>;

const NOMBRE_ITEM: Readonly<Record<AlcanceConItem, string>> = {
  SERVICIO: 'servicio',
  PAQUETE: 'paquete',
  PRODUCTO: 'producto',
};

async function buscarItems(alcance: AlcanceConItem, ids: number[]): Promise<ItemPromocion[]> {
  if (ids.length === 0) return [];
  const where = { id: { in: ids } };
  const select = { id: true, nombre: true, activo: true } as const;
  switch (alcance) {
    case 'SERVICIO':
      return prisma.servicio.findMany({ where, select: { ...select, precio: true } });
    case 'PAQUETE':
      return prisma.paquete.findMany({ where, select: { ...select, precio: true } });
    case 'PRODUCTO': {
      const productos = await prisma.producto.findMany({ where, select: { ...select, precioVenta: true } });
      return productos.map(({ precioVenta, ...producto }) => ({ ...producto, precio: precioVenta }));
    }
  }
}

// La referencia al ítem es polimórfica (sin llave foránea): se resuelve en una consulta por tipo.
async function conItems(promociones: Promocion[]): Promise<Array<{ promocion: Promocion; item: ItemPromocion | null }>> {
  const alcances: AlcanceConItem[] = ['SERVICIO', 'PAQUETE', 'PRODUCTO'];
  const porAlcance = new Map(
    await Promise.all(
      alcances.map(async (alcance) => {
        const ids = promociones.flatMap((promocion) =>
          promocion.aplicaA === alcance && promocion.referenciaId !== null ? [promocion.referenciaId] : [],
        );
        const items = await buscarItems(alcance, ids);
        return [alcance, new Map(items.map((item) => [item.id, item]))] as const;
      }),
    ),
  );
  return promociones.map((promocion) => ({
    promocion,
    item:
      promocion.aplicaA === 'GENERAL' || promocion.referenciaId === null
        ? null
        : (porAlcance.get(promocion.aplicaA)?.get(promocion.referenciaId) ?? null),
  }));
}

async function publicar(promocion: Promocion): Promise<PromocionPublica> {
  const [resuelta] = await conItems([promocion]);
  return mapearPromocion(promocion, resuelta?.item ?? null);
}

async function obtenerPromocionEntidad(id: number): Promise<Promocion> {
  const promocion = await prisma.promocion.findUnique({ where: { id } });
  if (!promocion) {
    throw new NotFoundError('La promoción solicitada no existe');
  }
  return promocion;
}

// El ítem de una promoción específica debe existir y estar activo.
async function validarItem(aplicaA: Promocion['aplicaA'], referenciaId: number | null, accion: string): Promise<void> {
  if (aplicaA === 'GENERAL' || referenciaId === null) return;
  const nombreTipo = NOMBRE_ITEM[aplicaA];
  const [item] = await buscarItems(aplicaA, [referenciaId]);
  if (!item) {
    const mensaje = `El ${nombreTipo} seleccionado no existe`;
    throw new ValidationError(mensaje, [{ campo: 'referenciaId', mensaje }]);
  }
  if (!item.activo) {
    throw new ReglaNegocioError(`No puedes ${accion} la promoción: el ${nombreTipo} «${item.nombre}» está inactivo`);
  }
}

function filtroVigencia(vigencia: NonNullable<ListarPromocionesQuery['vigencia']>): Prisma.PromocionWhereInput {
  const hoy = diaAFecha(diaDeNegocio());
  switch (vigencia) {
    case 'programadas':
      return { fechaInicio: { gt: hoy } };
    case 'vencidas':
      return { fechaFin: { lt: hoy } };
    case 'vigentes':
      return {
        AND: [
          { OR: [{ fechaInicio: null }, { fechaInicio: { lte: hoy } }] },
          { OR: [{ fechaFin: null }, { fechaFin: { gte: hoy } }] },
        ],
      };
  }
}

function construirFiltro(consulta: ListarPromocionesQuery): Prisma.PromocionWhereInput {
  const condiciones: Prisma.PromocionWhereInput[] = [];
  if (consulta.activo !== undefined) condiciones.push({ activo: consulta.activo });
  if (consulta.visiblePublico !== undefined) condiciones.push({ visiblePublico: consulta.visiblePublico });
  if (consulta.tipo) condiciones.push({ tipoDescuento: consulta.tipo });
  if (consulta.vigencia) condiciones.push(filtroVigencia(consulta.vigencia));
  if (consulta.busqueda) {
    condiciones.push({
      OR: [{ nombre: { contains: consulta.busqueda } }, { descripcion: { contains: consulta.busqueda } }],
    });
  }
  return { AND: condiciones };
}

export async function listarPromociones(
  consulta: ListarPromocionesQuery,
): Promise<ResultadoPaginado<PromocionPublica>> {
  const filtro = construirFiltro(consulta);
  const [total, promociones] = await prisma.$transaction([
    prisma.promocion.count({ where: filtro }),
    prisma.promocion.findMany({
      where: filtro,
      orderBy: [{ [consulta.orden]: consulta.direccion }, { id: 'asc' }],
      skip: (consulta.pagina - 1) * consulta.porPagina,
      take: consulta.porPagina,
    }),
  ]);
  const resueltas = await conItems(promociones);

  return {
    datos: resueltas.map(({ promocion, item }) => mapearPromocion(promocion, item)),
    total,
    pagina: consulta.pagina,
    porPagina: consulta.porPagina,
  };
}

// El detalle añade un ejemplo del precio resultante sobre el ítem (dos unidades en un 2x1).
export async function obtenerPromocion(id: number) {
  const promocion = await obtenerPromocionEntidad(id);
  const [resuelta] = await conItems([promocion]);
  const item = resuelta?.item ?? null;
  let ejemplo = null;
  if (item) {
    const cantidad = promocion.tipoDescuento === 'DOS_POR_UNO' ? 2 : 1;
    const resultado = calcularDescuento(promocion, item.precio, cantidad);
    ejemplo = {
      cantidad,
      subtotal: resultado.subtotal.toNumber(),
      descuento: resultado.descuento.toNumber(),
      total: resultado.total.toNumber(),
    };
  }
  return { ...mapearPromocion(promocion, item), ejemplo };
}

// Convierte los datos validados al formato de la tabla (2x1 guarda valor 0; GENERAL no tiene referencia).
function datosPersistibles(datos: CrearPromocionInput | ActualizarPromocionInput) {
  return {
    nombre: datos.nombre,
    descripcion: datos.descripcion ?? null,
    tipoDescuento: datos.tipoDescuento,
    valor: datos.tipoDescuento === 'DOS_POR_UNO' ? 0 : (datos.valor ?? 0),
    aplicaA: datos.aplicaA,
    referenciaId: datos.aplicaA === 'GENERAL' ? null : (datos.referenciaId ?? null),
    fechaInicio: datos.fechaInicio ? diaAFecha(datos.fechaInicio) : null,
    fechaFin: datos.fechaFin ? diaAFecha(datos.fechaFin) : null,
    activo: datos.activo,
    visiblePublico: datos.visiblePublico,
  };
}

// La promoción y su ítem viven en la misma fila: cada escritura es atómica.
export async function crearPromocion(datos: CrearPromocionInput): Promise<PromocionPublica> {
  await validarItem(datos.aplicaA, datos.referenciaId ?? null, 'guardar');
  return publicar(await prisma.promocion.create({ data: datosPersistibles(datos) }));
}

export async function actualizarPromocion(id: number, datos: ActualizarPromocionInput): Promise<PromocionPublica> {
  await obtenerPromocionEntidad(id);
  await validarItem(datos.aplicaA, datos.referenciaId ?? null, 'guardar');
  return publicar(await prisma.promocion.update({ where: { id }, data: datosPersistibles(datos) }));
}

// Borrado lógico. Desactivar siempre se permite; reactivar exige que el ítem esté activo.
export async function cambiarEstadoPromocion(id: number, activo: boolean): Promise<PromocionPublica> {
  const actual = await obtenerPromocionEntidad(id);
  if (activo) {
    await validarItem(actual.aplicaA, actual.referenciaId, 'activar');
  }
  return publicar(await prisma.promocion.update({ where: { id }, data: { activo } }));
}
