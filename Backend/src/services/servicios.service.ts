import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { ConflictoError, NotFoundError } from '../errors/index.js';
import type {
  ActualizarServicioInput,
  CrearServicioInput,
  ListarServiciosQuery,
} from '../schemas/servicios.schema.js';
import type { ResultadoPaginado } from '../types/paginacion.types.js';
import {
  eliminarImagenCatalogo,
  escribirImagenCatalogo,
  exigirImagen,
  type ImagenRecibida,
} from './imagenes-catalogo.service.js';
import { mapearServicio } from './mapeos.js';

type ServicioPublico = ReturnType<typeof mapearServicio>;

async function obtenerServicioEntidad(id: number) {
  const servicio = await prisma.servicio.findUnique({ where: { id } });
  if (!servicio) {
    throw new NotFoundError('El servicio solicitado no existe');
  }
  return servicio;
}

// El nombre se controla aquí (no hay índice único en BD). La intercalación de MySQL
// no distingue mayúsculas, así que "baño" y "Baño" se consideran el mismo nombre.
async function validarNombreDisponible(nombre: string, idActual?: number): Promise<void> {
  const existente = await prisma.servicio.findFirst({
    where: { nombre, ...(idActual !== undefined ? { id: { not: idActual } } : {}) },
    select: { id: true },
  });
  if (existente) {
    throw new ConflictoError(`Ya existe un servicio llamado «${nombre}»`, 'NOMBRE_DUPLICADO', [
      { campo: 'nombre', mensaje: 'Ya existe un servicio con este nombre' },
    ]);
  }
}

function construirFiltro(consulta: ListarServiciosQuery): Prisma.ServicioWhereInput {
  const filtro: Prisma.ServicioWhereInput = {};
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

export async function listarServicios(consulta: ListarServiciosQuery): Promise<ResultadoPaginado<ServicioPublico>> {
  const filtro = construirFiltro(consulta);
  const [total, servicios] = await prisma.$transaction([
    prisma.servicio.count({ where: filtro }),
    prisma.servicio.findMany({
      where: filtro,
      orderBy: [{ [consulta.orden]: consulta.direccion }, { id: 'asc' }],
      skip: (consulta.pagina - 1) * consulta.porPagina,
      take: consulta.porPagina,
    }),
  ]);

  return {
    datos: servicios.map(mapearServicio),
    total,
    pagina: consulta.pagina,
    porPagina: consulta.porPagina,
  };
}

export async function obtenerServicio(id: number): Promise<ServicioPublico> {
  return mapearServicio(await obtenerServicioEntidad(id));
}

export async function crearServicio(datos: CrearServicioInput): Promise<ServicioPublico> {
  await validarNombreDisponible(datos.nombre);
  const servicio = await prisma.servicio.create({
    data: {
      nombre: datos.nombre,
      descripcion: datos.descripcion ?? null,
      precio: datos.precio,
      ...(datos.duracionMinutos !== undefined ? { duracionMinutos: datos.duracionMinutos } : {}),
      activo: datos.activo,
      visiblePublico: datos.visiblePublico,
    },
  });
  return mapearServicio(servicio);
}

export async function actualizarServicio(id: number, datos: ActualizarServicioInput): Promise<ServicioPublico> {
  await obtenerServicioEntidad(id);
  await validarNombreDisponible(datos.nombre, id);
  const servicio = await prisma.servicio.update({
    where: { id },
    data: {
      nombre: datos.nombre,
      descripcion: datos.descripcion ?? null,
      precio: datos.precio,
      ...(datos.duracionMinutos !== undefined ? { duracionMinutos: datos.duracionMinutos } : {}),
      activo: datos.activo,
      visiblePublico: datos.visiblePublico,
    },
  });
  return mapearServicio(servicio);
}

// Borrado lógico: un servicio nunca se elimina físicamente para conservar el historial de órdenes y paquetes.
export async function cambiarEstadoServicio(id: number, activo: boolean): Promise<ServicioPublico> {
  await obtenerServicioEntidad(id);
  const servicio = await prisma.servicio.update({ where: { id }, data: { activo } });
  return mapearServicio(servicio);
}

// Sube o reemplaza la imagen pública del servicio. Devuelve el servicio y si hubo reemplazo.
export async function guardarImagenServicio(
  id: number,
  archivo: ImagenRecibida | undefined,
): Promise<{ reemplazada: boolean; servicio: ServicioPublico }> {
  const imagen = exigirImagen(archivo, 'servicio');
  const actual = await obtenerServicioEntidad(id);
  const nombreArchivo = await escribirImagenCatalogo(`servicio-${actual.id}`, imagen);
  const servicio = await prisma.servicio.update({ where: { id }, data: { imagenUrl: nombreArchivo } });

  // Con la referencia ya actualizada, se limpia el archivo anterior.
  await eliminarImagenCatalogo(actual.imagenUrl);

  return { reemplazada: actual.imagenUrl !== null, servicio: mapearServicio(servicio) };
}

// Quita la imagen del servicio (si no tenía, no hace nada).
export async function eliminarImagenServicio(id: number): Promise<ServicioPublico> {
  const actual = await obtenerServicioEntidad(id);
  if (actual.imagenUrl === null) {
    return mapearServicio(actual);
  }
  const servicio = await prisma.servicio.update({ where: { id }, data: { imagenUrl: null } });
  await eliminarImagenCatalogo(actual.imagenUrl);
  return mapearServicio(servicio);
}
