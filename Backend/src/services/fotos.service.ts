import { existsSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CAMPO_FOTO, CARPETA_FOTOS_MASCOTAS, CARPETA_FOTOS_VISITAS } from '../config/multer.js';
import { prisma } from '../config/prisma.js';
import { ArchivoInvalidoError, NotFoundError, ReglaNegocioError, ValidationError } from '../errors/index.js';
import {
  generarNombreImagen,
  resolverRutaConfinada,
  tipoImagenPorContenido,
  tipoImagenPorExtension,
  TIPOS_IMAGEN_CATALOGO,
} from '../utils/archivos.js';
import type { ArchivoRecibido } from './consentimientos.service.js';
import { urlFotoMascota, urlFotoVisita } from './mapeos.js';

export interface ArchivoFoto {
  rutaAbsoluta: string;
  mime: string;
}

// ---------------------------------------------------------------------------
// Operaciones comunes sobre archivos
// ---------------------------------------------------------------------------

// Valida la foto recibida (multer ya filtró extensión, MIME y tamaño) y la escribe con un nombre generado.
async function escribirFoto(carpeta: string, prefijo: string, archivo: ArchivoRecibido | undefined): Promise<string> {
  if (!archivo) {
    throw new ValidationError('Debes adjuntar la foto', [
      { campo: CAMPO_FOTO, mensaje: 'Selecciona una imagen JPG, JPEG, PNG o WEBP' },
    ]);
  }
  // El contenido real debe coincidir con la extensión declarada.
  const tipoDeclarado = tipoImagenPorExtension(archivo.originalname);
  const tipoReal = tipoImagenPorContenido(archivo.buffer);
  if (!tipoReal || tipoReal !== tipoDeclarado) {
    throw new ArchivoInvalidoError(
      'El contenido del archivo no corresponde a una imagen JPG, PNG o WEBP válida o no coincide con su extensión',
    );
  }
  await mkdir(carpeta, { recursive: true });
  const nombre = generarNombreImagen(prefijo, tipoReal);
  await writeFile(join(carpeta, nombre), archivo.buffer, { flag: 'wx' });
  return nombre;
}

// Borra un archivo guardado, solo si su nombre queda confinado en la carpeta.
async function borrarFoto(carpeta: string, nombre: string | null): Promise<void> {
  const ruta = nombre ? resolverRutaConfinada(carpeta, nombre) : null;
  if (ruta) {
    await rm(ruta, { force: true });
  }
}

function ubicarFoto(carpeta: string, nombre: string | null, mensajeSinFoto: string): ArchivoFoto {
  if (!nombre) {
    throw new NotFoundError(mensajeSinFoto);
  }
  const tipo = tipoImagenPorExtension(nombre);
  const rutaAbsoluta = resolverRutaConfinada(carpeta, nombre);
  if (!tipo || !rutaAbsoluta || !existsSync(rutaAbsoluta)) {
    throw new NotFoundError('El archivo de la foto no se encontró en el servidor');
  }
  return { rutaAbsoluta, mime: TIPOS_IMAGEN_CATALOGO[tipo].mime };
}

// ---------------------------------------------------------------------------
// Foto de perfil de la mascota
// ---------------------------------------------------------------------------

async function obtenerMascotaFoto(id: number) {
  const mascota = await prisma.mascota.findUnique({
    where: { id },
    select: { id: true, activo: true, fotoRuta: true, fotoActualizadaEn: true },
  });
  if (!mascota) {
    throw new NotFoundError('La mascota solicitada no existe');
  }
  return mascota;
}

// Sube o reemplaza la foto de perfil. Devuelve la nueva URL y si hubo reemplazo.
export async function guardarFotoMascota(mascotaId: number, archivo: ArchivoRecibido | undefined) {
  const mascota = await obtenerMascotaFoto(mascotaId);
  if (!mascota.activo) {
    throw new ReglaNegocioError('No puedes cargar la foto de una mascota desactivada');
  }
  const nombre = await escribirFoto(CARPETA_FOTOS_MASCOTAS, `mascota-${mascota.id}`, archivo);
  const actualizada = await prisma.mascota.update({
    where: { id: mascota.id },
    data: { fotoRuta: nombre, fotoActualizadaEn: new Date() },
    select: { id: true, fotoRuta: true, fotoActualizadaEn: true },
  });
  // Con la referencia ya actualizada, se limpia el archivo anterior.
  await borrarFoto(CARPETA_FOTOS_MASCOTAS, mascota.fotoRuta);
  return { reemplazada: mascota.fotoRuta !== null, fotoUrl: urlFotoMascota(actualizada) };
}

export async function eliminarFotoMascota(mascotaId: number): Promise<void> {
  const mascota = await obtenerMascotaFoto(mascotaId);
  if (!mascota.fotoRuta) {
    throw new NotFoundError('La mascota no tiene una foto cargada');
  }
  await prisma.mascota.update({ where: { id: mascota.id }, data: { fotoRuta: null, fotoActualizadaEn: null } });
  await borrarFoto(CARPETA_FOTOS_MASCOTAS, mascota.fotoRuta);
}

export async function obtenerArchivoFotoMascota(mascotaId: number): Promise<ArchivoFoto> {
  const mascota = await obtenerMascotaFoto(mascotaId);
  return ubicarFoto(CARPETA_FOTOS_MASCOTAS, mascota.fotoRuta, 'La mascota no tiene una foto cargada');
}

// ---------------------------------------------------------------------------
// Foto de la visita (orden de servicio)
// ---------------------------------------------------------------------------

async function obtenerOrdenFoto(id: number) {
  const orden = await prisma.ordenServicio.findUnique({
    where: { id },
    select: { id: true, estado: true, fotoRuta: true, fotoActualizadaEn: true },
  });
  if (!orden) {
    throw new NotFoundError('La orden solicitada no existe');
  }
  return orden;
}

export async function guardarFotoVisita(ordenId: number, archivo: ArchivoRecibido | undefined) {
  const orden = await obtenerOrdenFoto(ordenId);
  if (orden.estado === 'CANCELADO') {
    throw new ReglaNegocioError('No puedes cargar la foto de una orden cancelada');
  }
  const nombre = await escribirFoto(CARPETA_FOTOS_VISITAS, `orden-${orden.id}`, archivo);
  const actualizada = await prisma.ordenServicio.update({
    where: { id: orden.id },
    data: { fotoRuta: nombre, fotoActualizadaEn: new Date() },
    select: { id: true, fotoRuta: true, fotoActualizadaEn: true },
  });
  await borrarFoto(CARPETA_FOTOS_VISITAS, orden.fotoRuta);
  return { reemplazada: orden.fotoRuta !== null, fotoUrl: urlFotoVisita(actualizada) };
}

export async function eliminarFotoVisita(ordenId: number): Promise<void> {
  const orden = await obtenerOrdenFoto(ordenId);
  if (!orden.fotoRuta) {
    throw new NotFoundError('La orden no tiene una foto de la visita');
  }
  await prisma.ordenServicio.update({ where: { id: orden.id }, data: { fotoRuta: null, fotoActualizadaEn: null } });
  await borrarFoto(CARPETA_FOTOS_VISITAS, orden.fotoRuta);
}

export async function obtenerArchivoFotoVisita(ordenId: number): Promise<ArchivoFoto> {
  const orden = await obtenerOrdenFoto(ordenId);
  return ubicarFoto(CARPETA_FOTOS_VISITAS, orden.fotoRuta, 'La orden no tiene una foto de la visita');
}
