import type { Prisma, PublicacionGanador } from '@prisma/client';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CAMPO_IMAGEN_GANADOR, CARPETA_IMAGENES_GANADORES } from '../config/multer.js';
import { prisma } from '../config/prisma.js';
import { ArchivoInvalidoError, NotFoundError, ValidationError } from '../errors/index.js';
import type { CambiarEstadoPublicacionInput, ReordenarGaleriaInput } from '../schemas/galeria.schema.js';
import type { ActualizarGanadorInput, CrearGanadorInput } from '../schemas/ganadores.schema.js';
import {
  generarNombreImagen,
  resolverRutaConfinada,
  tipoImagenPorContenido,
  tipoImagenPorExtension,
} from '../utils/archivos.js';
import { diaAFecha, diaDeNegocio, fechaADia } from '../utils/promociones.js';
import type { ImagenRecibida } from './imagenes-catalogo.service.js';
import { mapearGanador, mapearGanadorPublico } from './mapeos.js';

export const MAXIMO_GANADORES_PUBLICOS = 12;

const ORDEN_LISTADO = [
  { orden: 'asc' },
  { fechaEntrega: 'desc' },
  { id: 'desc' },
] satisfies Prisma.PublicacionGanadorOrderByWithRelationInput[];

async function obtenerEntidad(id: number): Promise<PublicacionGanador> {
  const ganador = await prisma.publicacionGanador.findUnique({ where: { id } });
  if (!ganador) {
    throw new NotFoundError('La publicación solicitada no existe');
  }
  return ganador;
}

async function exigirCampana(campanaId: number | null): Promise<void> {
  if (campanaId === null) return;
  const campana = await prisma.campanaFidelizacion.findUnique({ where: { id: campanaId }, select: { id: true } });
  if (!campana) {
    throw new ValidationError('La campaña seleccionada no existe', [
      { campo: 'campanaId', mensaje: 'Elige otra campaña o déjala sin vincular' },
    ]);
  }
}

function exigirLimiteCoherente(fechaEntrega: string, visibleHasta: string | null): void {
  if (visibleHasta !== null && visibleHasta < fechaEntrega) {
    throw new ValidationError('La fecha límite no puede ser anterior a la fecha de entrega', [
      { campo: 'visibleHasta', mensaje: 'Elige el día de la entrega o uno posterior' },
    ]);
  }
}

async function borrarArchivo(nombre: string | null): Promise<void> {
  const ruta = nombre ? resolverRutaConfinada(CARPETA_IMAGENES_GANADORES, nombre) : null;
  if (ruta) {
    await rm(ruta, { force: true });
  }
}

export async function listarGanadores() {
  const ganadores = await prisma.publicacionGanador.findMany({ orderBy: ORDEN_LISTADO });
  return ganadores.map(mapearGanador);
}

export async function listarGanadoresPublicos() {
  const ganadores = await prisma.publicacionGanador.findMany({
    where: {
      activo: true,
      visiblePublico: true,
      autorizacionCliente: true,
      // El día límite es inclusivo: se compara con el día de hoy en Colombia.
      OR: [{ visibleHasta: null }, { visibleHasta: { gte: diaAFecha(diaDeNegocio()) } }],
    },
    orderBy: ORDEN_LISTADO,
    take: MAXIMO_GANADORES_PUBLICOS,
  });
  return ganadores.map(mapearGanadorPublico);
}

export async function obtenerGanador(id: number) {
  return mapearGanador(await obtenerEntidad(id));
}

export async function crearGanador({ fechaEntrega, visiblePublico, visibleHasta, ...datos }: CrearGanadorInput) {
  const entrega = fechaEntrega ?? diaDeNegocio();
  exigirLimiteCoherente(entrega, visibleHasta ?? null);
  await exigirCampana(datos.campanaId);
  // Las nuevas quedan de primeras en el muro.
  const primera = await prisma.publicacionGanador.aggregate({ _min: { orden: true } });
  const creado = await prisma.publicacionGanador.create({
    data: {
      ...datos,
      fechaEntrega: diaAFecha(entrega),
      visibleHasta: visibleHasta ? diaAFecha(visibleHasta) : null,
      visiblePublico: visiblePublico ?? true,
      orden: (primera._min.orden ?? 1) - 1,
    },
  });
  return mapearGanador(creado);
}

export async function actualizarGanador(
  id: number,
  { fechaEntrega, visiblePublico, visibleHasta, ...datos }: ActualizarGanadorInput,
) {
  const actual = await obtenerEntidad(id);
  const limiteActual = actual.visibleHasta ? fechaADia(actual.visibleHasta) : null;
  exigirLimiteCoherente(
    fechaEntrega ?? fechaADia(actual.fechaEntrega),
    visibleHasta !== undefined ? visibleHasta : limiteActual,
  );
  await exigirCampana(datos.campanaId);
  const actualizado = await prisma.publicacionGanador.update({
    where: { id },
    data: {
      ...datos,
      ...(fechaEntrega !== undefined ? { fechaEntrega: diaAFecha(fechaEntrega) } : {}),
      ...(visiblePublico !== undefined ? { visiblePublico } : {}),
      ...(visibleHasta !== undefined ? { visibleHasta: visibleHasta ? diaAFecha(visibleHasta) : null } : {}),
    },
  });
  return mapearGanador(actualizado);
}

export async function cambiarEstadoGanador(id: number, datos: CambiarEstadoPublicacionInput) {
  await obtenerEntidad(id);
  const actualizado = await prisma.publicacionGanador.update({
    where: { id },
    data: {
      ...(datos.activo !== undefined ? { activo: datos.activo } : {}),
      ...(datos.visiblePublico !== undefined ? { visiblePublico: datos.visiblePublico } : {}),
    },
  });
  return mapearGanador(actualizado);
}

export async function reordenarGanadores({ ids }: ReordenarGaleriaInput) {
  const existentes = await prisma.publicacionGanador.findMany({ select: { id: true } });
  const idsExistentes = new Set(existentes.map((ganador) => ganador.id));
  if (ids.length !== idsExistentes.size || ids.some((id) => !idsExistentes.has(id))) {
    throw new ValidationError('La lista debe incluir todos los ganadores, sin repetir', [
      { campo: 'ids', mensaje: 'Recarga el muro e inténtalo de nuevo' },
    ]);
  }
  await prisma.$transaction(
    ids.map((id, indice) => prisma.publicacionGanador.update({ where: { id }, data: { orden: indice + 1 } })),
  );
  return listarGanadores();
}

// Borrado físico (sin historial que conservar) junto con su foto.
export async function eliminarGanador(id: number): Promise<void> {
  const ganador = await obtenerEntidad(id);
  await prisma.publicacionGanador.delete({ where: { id } });
  await borrarArchivo(ganador.imagenRuta);
}

export async function guardarImagen(id: number, archivo: ImagenRecibida | undefined) {
  if (!archivo) {
    throw new ValidationError('Debes adjuntar la imagen', [
      { campo: CAMPO_IMAGEN_GANADOR, mensaje: 'Selecciona una imagen JPG, JPEG, PNG o WEBP' },
    ]);
  }
  const ganador = await obtenerEntidad(id);

  // El contenido real debe coincidir con la extensión declarada (multer ya filtró extensión, MIME y tamaño).
  const tipoDeclarado = tipoImagenPorExtension(archivo.originalname);
  const tipoReal = tipoImagenPorContenido(archivo.buffer);
  if (!tipoReal || tipoReal !== tipoDeclarado) {
    throw new ArchivoInvalidoError(
      'El contenido del archivo no corresponde a una imagen JPG, PNG o WEBP válida o no coincide con su extensión',
    );
  }
  await mkdir(CARPETA_IMAGENES_GANADORES, { recursive: true });
  const nombre = generarNombreImagen(`ganador-${ganador.id}`, tipoReal);
  await writeFile(join(CARPETA_IMAGENES_GANADORES, nombre), archivo.buffer, { flag: 'wx' });

  const actualizado = await prisma.publicacionGanador.update({ where: { id }, data: { imagenRuta: nombre } });
  await borrarArchivo(ganador.imagenRuta);
  return { reemplazada: ganador.imagenRuta !== null, ganador: mapearGanador(actualizado) };
}

export async function eliminarImagen(id: number) {
  const ganador = await obtenerEntidad(id);
  if (!ganador.imagenRuta) {
    throw new NotFoundError('La publicación no tiene foto');
  }
  const actualizado = await prisma.publicacionGanador.update({ where: { id }, data: { imagenRuta: null } });
  await borrarArchivo(ganador.imagenRuta);
  return mapearGanador(actualizado);
}
