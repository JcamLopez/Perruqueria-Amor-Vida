import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { ConflictoError, NotFoundError, ReglaNegocioError, ValidationError } from '../errors/index.js';
import type {
  ActualizarPaqueteInput,
  CrearPaqueteInput,
  ListarPaquetesQuery,
} from '../schemas/paquetes.schema.js';
import type { ResultadoPaginado } from '../types/paginacion.types.js';
import {
  eliminarImagenCatalogo,
  escribirImagenCatalogo,
  exigirImagen,
  type ImagenRecibida,
} from './imagenes-catalogo.service.js';
import { mapearPaquete } from './mapeos.js';

type PaquetePublico = ReturnType<typeof mapearPaquete>;

const CON_SERVICIOS = {
  servicios: { include: { servicio: true }, orderBy: { servicio: { nombre: 'asc' } } },
} satisfies Prisma.PaqueteInclude;

async function obtenerPaqueteEntidad(id: number) {
  const paquete = await prisma.paquete.findUnique({ where: { id }, include: CON_SERVICIOS });
  if (!paquete) {
    throw new NotFoundError('El paquete solicitado no existe');
  }
  return paquete;
}

// El nombre se controla aquí (no hay índice único en BD). La intercalación de MySQL
// no distingue mayúsculas.
async function validarNombreDisponible(nombre: string, idActual?: number): Promise<void> {
  const existente = await prisma.paquete.findFirst({
    where: { nombre, ...(idActual !== undefined ? { id: { not: idActual } } : {}) },
    select: { id: true },
  });
  if (existente) {
    throw new ConflictoError(`Ya existe un paquete llamado «${nombre}»`, 'NOMBRE_DUPLICADO', [
      { campo: 'nombre', mensaje: 'Ya existe un paquete con este nombre' },
    ]);
  }
}

function exigirServiciosActivos(servicios: Array<{ nombre: string; activo: boolean }>, accion: string): void {
  const inactivos = servicios.filter((servicio) => !servicio.activo).map((servicio) => `«${servicio.nombre}»`);
  if (inactivos.length > 0) {
    throw new ReglaNegocioError(`No puedes ${accion} el paquete con servicios inactivos: ${inactivos.join(', ')}`);
  }
}

// Todos los servicios elegidos deben existir y estar activos.
async function validarServiciosDelPaquete(servicioIds: number[]): Promise<void> {
  const servicios = await prisma.servicio.findMany({
    where: { id: { in: servicioIds } },
    select: { id: true, nombre: true, activo: true },
  });
  if (servicios.length !== servicioIds.length) {
    throw new ValidationError('Alguno de los servicios seleccionados no existe', [
      { campo: 'servicioIds', mensaje: 'Alguno de los servicios seleccionados no existe' },
    ]);
  }
  exigirServiciosActivos(servicios, 'guardar');
}

function construirFiltro(consulta: ListarPaquetesQuery): Prisma.PaqueteWhereInput {
  const filtro: Prisma.PaqueteWhereInput = {};
  if (consulta.activo !== undefined) {
    filtro.activo = consulta.activo;
  }
  if (consulta.visiblePublico !== undefined) {
    filtro.visiblePublico = consulta.visiblePublico;
  }
  if (consulta.busqueda) {
    filtro.OR = [{ nombre: { contains: consulta.busqueda } }, { descripcion: { contains: consulta.busqueda } }];
  }
  return filtro;
}

export async function listarPaquetes(consulta: ListarPaquetesQuery): Promise<ResultadoPaginado<PaquetePublico>> {
  const filtro = construirFiltro(consulta);
  const [total, paquetes] = await prisma.$transaction([
    prisma.paquete.count({ where: filtro }),
    prisma.paquete.findMany({
      where: filtro,
      include: CON_SERVICIOS,
      orderBy: [{ [consulta.orden]: consulta.direccion }, { id: 'asc' }],
      skip: (consulta.pagina - 1) * consulta.porPagina,
      take: consulta.porPagina,
    }),
  ]);

  return {
    datos: paquetes.map(mapearPaquete),
    total,
    pagina: consulta.pagina,
    porPagina: consulta.porPagina,
  };
}

export async function obtenerPaquete(id: number): Promise<PaquetePublico> {
  return mapearPaquete(await obtenerPaqueteEntidad(id));
}

// La escritura anidada de Prisma guarda el paquete y sus servicios en una sola transacción.
export async function crearPaquete(datos: CrearPaqueteInput): Promise<PaquetePublico> {
  await validarNombreDisponible(datos.nombre);
  await validarServiciosDelPaquete(datos.servicioIds);
  const paquete = await prisma.paquete.create({
    data: {
      nombre: datos.nombre,
      descripcion: datos.descripcion ?? null,
      precio: datos.precio,
      ...(datos.duracionMinutos !== undefined ? { duracionMinutos: datos.duracionMinutos } : {}),
      activo: datos.activo,
      visiblePublico: datos.visiblePublico,
      servicios: { create: datos.servicioIds.map((servicioId) => ({ servicioId })) },
    },
    include: CON_SERVICIOS,
  });
  return mapearPaquete(paquete);
}

export async function actualizarPaquete(id: number, datos: ActualizarPaqueteInput): Promise<PaquetePublico> {
  await obtenerPaqueteEntidad(id);
  await validarNombreDisponible(datos.nombre, id);
  await validarServiciosDelPaquete(datos.servicioIds);
  const paquete = await prisma.paquete.update({
    where: { id },
    data: {
      nombre: datos.nombre,
      descripcion: datos.descripcion ?? null,
      precio: datos.precio,
      ...(datos.duracionMinutos !== undefined ? { duracionMinutos: datos.duracionMinutos } : {}),
      activo: datos.activo,
      visiblePublico: datos.visiblePublico,
      servicios: { deleteMany: {}, create: datos.servicioIds.map((servicioId) => ({ servicioId })) },
    },
    include: CON_SERVICIOS,
  });
  return mapearPaquete(paquete);
}

// Borrado lógico. Desactivar siempre se permite; reactivar exige que todos sus servicios estén activos.
export async function cambiarEstadoPaquete(id: number, activo: boolean): Promise<PaquetePublico> {
  const actual = await obtenerPaqueteEntidad(id);
  if (activo) {
    exigirServiciosActivos(
      actual.servicios.map((relacion) => relacion.servicio),
      'activar',
    );
  }
  const paquete = await prisma.paquete.update({ where: { id }, data: { activo }, include: CON_SERVICIOS });
  return mapearPaquete(paquete);
}

// Sube o reemplaza la imagen pública del paquete. Devuelve el paquete y si hubo reemplazo.
export async function guardarImagenPaquete(
  id: number,
  archivo: ImagenRecibida | undefined,
): Promise<{ reemplazada: boolean; paquete: PaquetePublico }> {
  const imagen = exigirImagen(archivo, 'paquete');
  const actual = await obtenerPaqueteEntidad(id);
  const nombreArchivo = await escribirImagenCatalogo(`paquete-${actual.id}`, imagen);
  const paquete = await prisma.paquete.update({
    where: { id },
    data: { imagenUrl: nombreArchivo },
    include: CON_SERVICIOS,
  });

  // Con la referencia ya actualizada, se limpia el archivo anterior.
  await eliminarImagenCatalogo(actual.imagenUrl);

  return { reemplazada: actual.imagenUrl !== null, paquete: mapearPaquete(paquete) };
}

// Quita la imagen del paquete (si no tenía, no hace nada).
export async function eliminarImagenPaquete(id: number): Promise<PaquetePublico> {
  const actual = await obtenerPaqueteEntidad(id);
  if (actual.imagenUrl === null) {
    return mapearPaquete(actual);
  }
  const paquete = await prisma.paquete.update({ where: { id }, data: { imagenUrl: null }, include: CON_SERVICIOS });
  await eliminarImagenCatalogo(actual.imagenUrl);
  return mapearPaquete(paquete);
}
