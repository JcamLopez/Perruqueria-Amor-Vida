import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Prisma } from '@prisma/client';
import { CAMPO_IMAGEN_CATALOGO, CARPETA_IMAGENES_CATALOGO } from '../config/multer.js';
import { prisma } from '../config/prisma.js';
import { ArchivoInvalidoError, ConflictoError, NotFoundError, ValidationError } from '../errors/index.js';
import type {
  ActualizarServicioInput,
  CrearServicioInput,
  ListarServiciosQuery,
} from '../schemas/servicios.schema.js';
import type { ResultadoPaginado } from '../types/paginacion.types.js';
import {
  generarNombreImagen,
  resolverRutaConfinada,
  tipoImagenPorContenido,
  tipoImagenPorExtension,
} from '../utils/archivos.js';
import { mapearServicio } from './mapeos.js';

type ServicioPublico = ReturnType<typeof mapearServicio>;

// Datos mínimos del archivo recibido por multer (en memoria).
export interface ImagenRecibida {
  originalname: string;
  buffer: Buffer;
}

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

async function eliminarArchivoImagen(nombreArchivo: string | null): Promise<void> {
  const ruta = nombreArchivo ? resolverRutaConfinada(CARPETA_IMAGENES_CATALOGO, nombreArchivo) : null;
  if (ruta) {
    await rm(ruta, { force: true });
  }
}

// Sube o reemplaza la imagen pública del servicio. Devuelve el servicio y si hubo reemplazo.
export async function guardarImagenServicio(
  id: number,
  archivo: ImagenRecibida | undefined,
): Promise<{ reemplazada: boolean; servicio: ServicioPublico }> {
  if (!archivo) {
    throw new ValidationError('Debes adjuntar la imagen del servicio', [
      { campo: CAMPO_IMAGEN_CATALOGO, mensaje: 'Selecciona una imagen JPG, JPEG, PNG o WEBP' },
    ]);
  }

  const actual = await obtenerServicioEntidad(id);

  // El contenido real debe coincidir con la extensión declarada (multer ya filtró extensión y MIME).
  const tipoDeclarado = tipoImagenPorExtension(archivo.originalname);
  const tipoReal = tipoImagenPorContenido(archivo.buffer);
  if (!tipoReal || tipoReal !== tipoDeclarado) {
    throw new ArchivoInvalidoError(
      'El contenido del archivo no corresponde a una imagen JPG, PNG o WEBP válida o no coincide con su extensión',
    );
  }

  await mkdir(CARPETA_IMAGENES_CATALOGO, { recursive: true });
  const nombreArchivo = generarNombreImagen(`servicio-${actual.id}`, tipoReal);
  await writeFile(join(CARPETA_IMAGENES_CATALOGO, nombreArchivo), archivo.buffer, { flag: 'wx' });

  const servicio = await prisma.servicio.update({ where: { id }, data: { imagenUrl: nombreArchivo } });

  // Con la referencia ya actualizada, se limpia el archivo anterior.
  await eliminarArchivoImagen(actual.imagenUrl);

  return { reemplazada: actual.imagenUrl !== null, servicio: mapearServicio(servicio) };
}

// Quita la imagen del servicio (si no tenía, no hace nada).
export async function eliminarImagenServicio(id: number): Promise<ServicioPublico> {
  const actual = await obtenerServicioEntidad(id);
  if (actual.imagenUrl === null) {
    return mapearServicio(actual);
  }
  const servicio = await prisma.servicio.update({ where: { id }, data: { imagenUrl: null } });
  await eliminarArchivoImagen(actual.imagenUrl);
  return mapearServicio(servicio);
}
