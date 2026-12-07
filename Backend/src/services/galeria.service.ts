import type { Prisma, PublicacionGaleria } from '@prisma/client';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CAMPO_IMAGEN_GALERIA, CARPETA_IMAGENES_GALERIA } from '../config/multer.js';
import { prisma } from '../config/prisma.js';
import { ArchivoInvalidoError, NotFoundError, ReglaNegocioError, ValidationError } from '../errors/index.js';
import type {
  ActualizarPublicacionInput,
  CambiarEstadoPublicacionInput,
  CampoImagenGaleria,
  CrearPublicacionInput,
  ReordenarGaleriaInput,
} from '../schemas/galeria.schema.js';
import {
  generarNombreImagen,
  resolverRutaConfinada,
  tipoImagenPorContenido,
  tipoImagenPorExtension,
} from '../utils/archivos.js';
import type { ImagenRecibida } from './imagenes-catalogo.service.js';
import { mapearPublicacionGaleria, mapearPublicacionPublica } from './mapeos.js';

// Columna de la BD que guarda cada imagen de la publicación.
const COLUMNA_IMAGEN = {
  antes: 'imagenAntesRuta',
  despues: 'imagenDespuesRuta',
  miniatura: 'miniaturaRuta',
} as const satisfies Record<CampoImagenGaleria, keyof PublicacionGaleria>;

// Qué imágenes admite cada tipo.
const CAMPOS_POR_TIPO: Readonly<Record<PublicacionGaleria['tipo'], readonly CampoImagenGaleria[]>> = {
  ANTES_DESPUES: ['antes', 'despues'],
  VIDEO: ['miniatura'],
};

const ORDEN_LISTADO = [{ orden: 'asc' }, { id: 'asc' }] satisfies Prisma.PublicacionGaleriaOrderByWithRelationInput[];

async function obtenerEntidad(id: number): Promise<PublicacionGaleria> {
  const publicacion = await prisma.publicacionGaleria.findUnique({ where: { id } });
  if (!publicacion) {
    throw new NotFoundError('La publicación solicitada no existe');
  }
  return publicacion;
}

async function borrarArchivo(nombre: string | null): Promise<void> {
  const ruta = nombre ? resolverRutaConfinada(CARPETA_IMAGENES_GALERIA, nombre) : null;
  if (ruta) {
    await rm(ruta, { force: true });
  }
}

export async function listarPublicaciones() {
  const publicaciones = await prisma.publicacionGaleria.findMany({ orderBy: ORDEN_LISTADO });
  return publicaciones.map(mapearPublicacionGaleria);
}

// Solo las activas, visibles y completas (Antes y Después con las dos fotos).
export async function listarPublicacionesPublicas() {
  const publicaciones = await prisma.publicacionGaleria.findMany({
    where: {
      activo: true,
      visiblePublico: true,
      OR: [
        { tipo: 'VIDEO', videoUrl: { not: null } },
        { tipo: 'ANTES_DESPUES', imagenAntesRuta: { not: null }, imagenDespuesRuta: { not: null } },
      ],
    },
    orderBy: ORDEN_LISTADO,
  });
  return publicaciones.map(mapearPublicacionPublica);
}

export async function obtenerPublicacion(id: number) {
  return mapearPublicacionGaleria(await obtenerEntidad(id));
}

export async function crearPublicacion(datos: CrearPublicacionInput) {
  // Las nuevas quedan al final de la vitrina.
  const ultima = await prisma.publicacionGaleria.aggregate({ _max: { orden: true } });
  const creada = await prisma.publicacionGaleria.create({
    data: {
      tipo: datos.tipo,
      titulo: datos.titulo,
      descripcion: datos.descripcion,
      visiblePublico: datos.visiblePublico ?? true,
      videoUrl: datos.tipo === 'VIDEO' ? datos.videoUrl : null,
      orden: (ultima._max.orden ?? 0) + 1,
    },
  });
  return mapearPublicacionGaleria(creada);
}

export async function actualizarPublicacion(id: number, datos: ActualizarPublicacionInput) {
  const publicacion = await obtenerEntidad(id);
  if (datos.videoUrl !== undefined && publicacion.tipo !== 'VIDEO') {
    throw new ValidationError('Las transformaciones Antes y Después no llevan enlace de video', [
      { campo: 'videoUrl', mensaje: 'Solo las publicaciones de video tienen enlace' },
    ]);
  }
  const actualizada = await prisma.publicacionGaleria.update({
    where: { id },
    data: {
      titulo: datos.titulo,
      descripcion: datos.descripcion,
      ...(datos.visiblePublico !== undefined ? { visiblePublico: datos.visiblePublico } : {}),
      ...(datos.videoUrl !== undefined ? { videoUrl: datos.videoUrl } : {}),
    },
  });
  return mapearPublicacionGaleria(actualizada);
}

export async function cambiarEstadoPublicacion(id: number, datos: CambiarEstadoPublicacionInput) {
  await obtenerEntidad(id);
  const actualizada = await prisma.publicacionGaleria.update({
    where: { id },
    data: {
      ...(datos.activo !== undefined ? { activo: datos.activo } : {}),
      ...(datos.visiblePublico !== undefined ? { visiblePublico: datos.visiblePublico } : {}),
    },
  });
  return mapearPublicacionGaleria(actualizada);
}

// Guarda el nuevo orden de toda la galería en una sola transacción.
export async function reordenarPublicaciones({ ids }: ReordenarGaleriaInput) {
  const existentes = await prisma.publicacionGaleria.findMany({ select: { id: true } });
  const idsExistentes = new Set(existentes.map((publicacion) => publicacion.id));
  if (ids.length !== idsExistentes.size || ids.some((id) => !idsExistentes.has(id))) {
    throw new ValidationError('La lista debe incluir todas las publicaciones de la galería, sin repetir', [
      { campo: 'ids', mensaje: 'Recarga la galería e inténtalo de nuevo' },
    ]);
  }
  await prisma.$transaction(
    ids.map((id, indice) => prisma.publicacionGaleria.update({ where: { id }, data: { orden: indice + 1 } })),
  );
  return listarPublicaciones();
}

// Borrado físico (sin historial que conservar) junto con sus archivos.
export async function eliminarPublicacion(id: number): Promise<void> {
  const publicacion = await obtenerEntidad(id);
  await prisma.publicacionGaleria.delete({ where: { id } });
  await Promise.all([
    borrarArchivo(publicacion.imagenAntesRuta),
    borrarArchivo(publicacion.imagenDespuesRuta),
    borrarArchivo(publicacion.miniaturaRuta),
  ]);
}

function exigirCampoDelTipo(publicacion: PublicacionGaleria, campo: CampoImagenGaleria): void {
  if (!CAMPOS_POR_TIPO[publicacion.tipo].includes(campo)) {
    throw new ReglaNegocioError(
      publicacion.tipo === 'VIDEO'
        ? 'Los videos solo admiten una imagen de portada (miniatura)'
        : 'Las transformaciones solo admiten las imágenes de antes y después',
    );
  }
}

// Sube o reemplaza una imagen (antes, después o miniatura) y borra la anterior.
export async function guardarImagen(id: number, campo: CampoImagenGaleria, archivo: ImagenRecibida | undefined) {
  if (!archivo) {
    throw new ValidationError('Debes adjuntar la imagen', [
      { campo: CAMPO_IMAGEN_GALERIA, mensaje: 'Selecciona una imagen JPG, JPEG, PNG o WEBP' },
    ]);
  }
  const publicacion = await obtenerEntidad(id);
  exigirCampoDelTipo(publicacion, campo);

  // El contenido real debe coincidir con la extensión declarada (multer ya filtró extensión, MIME y tamaño).
  const tipoDeclarado = tipoImagenPorExtension(archivo.originalname);
  const tipoReal = tipoImagenPorContenido(archivo.buffer);
  if (!tipoReal || tipoReal !== tipoDeclarado) {
    throw new ArchivoInvalidoError(
      'El contenido del archivo no corresponde a una imagen JPG, PNG o WEBP válida o no coincide con su extensión',
    );
  }
  await mkdir(CARPETA_IMAGENES_GALERIA, { recursive: true });
  const nombre = generarNombreImagen(`galeria-${publicacion.id}-${campo}`, tipoReal);
  await writeFile(join(CARPETA_IMAGENES_GALERIA, nombre), archivo.buffer, { flag: 'wx' });

  const columna = COLUMNA_IMAGEN[campo];
  const actualizada = await prisma.publicacionGaleria.update({ where: { id }, data: { [columna]: nombre } });
  await borrarArchivo(publicacion[columna]);
  return { reemplazada: publicacion[columna] !== null, publicacion: mapearPublicacionGaleria(actualizada) };
}

export async function eliminarImagen(id: number, campo: CampoImagenGaleria) {
  const publicacion = await obtenerEntidad(id);
  exigirCampoDelTipo(publicacion, campo);
  const columna = COLUMNA_IMAGEN[campo];
  if (!publicacion[columna]) {
    throw new NotFoundError('La publicación no tiene esa imagen');
  }
  const actualizada = await prisma.publicacionGaleria.update({ where: { id }, data: { [columna]: null } });
  await borrarArchivo(publicacion[columna]);
  return mapearPublicacionGaleria(actualizada);
}
