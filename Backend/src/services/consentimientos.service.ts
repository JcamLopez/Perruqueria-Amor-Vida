import { existsSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CAMPO_ARCHIVO_CONSENTIMIENTO, CARPETA_CONSENTIMIENTOS } from '../config/multer.js';
import { prisma } from '../config/prisma.js';
import { ArchivoInvalidoError, NotFoundError, ReglaNegocioError, ValidationError } from '../errors/index.js';
import {
  generarNombreSeguro,
  resolverRutaConfinada,
  textoParaNombreArchivo,
  tipoPorContenido,
  tipoPorExtension,
  TIPOS_CONSENTIMIENTO,
} from '../utils/archivos.js';
import { mapearEstadoConsentimiento } from './mapeos.js';

// Datos mínimos del archivo recibido por multer (en memoria).
export interface ArchivoRecibido {
  originalname: string;
  buffer: Buffer;
}

export interface ArchivoConsentimiento {
  rutaAbsoluta: string;
  mime: string;
  nombreDescarga: string;
}

async function obtenerMascotaConsentimiento(id: number) {
  const mascota = await prisma.mascota.findUnique({
    where: { id },
    select: { id: true, nombre: true, activo: true, consentimientoRuta: true, consentimientoFecha: true },
  });
  if (!mascota) {
    throw new NotFoundError('La mascota solicitada no existe');
  }
  return mascota;
}

export async function obtenerEstadoConsentimiento(mascotaId: number) {
  return mapearEstadoConsentimiento(await obtenerMascotaConsentimiento(mascotaId));
}

// Sube o reemplaza el consentimiento. Devuelve el estado nuevo y si hubo reemplazo.
export async function guardarConsentimiento(mascotaId: number, archivo: ArchivoRecibido | undefined) {
  if (!archivo) {
    throw new ValidationError('Debes adjuntar el archivo del consentimiento', [
      { campo: CAMPO_ARCHIVO_CONSENTIMIENTO, mensaje: 'Selecciona un archivo PDF, JPG, JPEG o PNG' },
    ]);
  }

  const mascota = await obtenerMascotaConsentimiento(mascotaId);
  if (!mascota.activo) {
    throw new ReglaNegocioError('No puedes cargar el consentimiento de una mascota desactivada');
  }

  // El contenido real debe coincidir con la extensión declarada (multer ya filtró extensión y MIME).
  const tipoDeclarado = tipoPorExtension(archivo.originalname);
  const tipoReal = tipoPorContenido(archivo.buffer);
  if (!tipoReal || tipoReal !== tipoDeclarado) {
    throw new ArchivoInvalidoError(
      'El contenido del archivo no corresponde a un PDF, JPG o PNG válido o no coincide con su extensión',
    );
  }

  await mkdir(CARPETA_CONSENTIMIENTOS, { recursive: true });
  const nombreArchivo = generarNombreSeguro(`mascota-${mascota.id}`, tipoReal);
  await writeFile(join(CARPETA_CONSENTIMIENTOS, nombreArchivo), archivo.buffer, { flag: 'wx' });

  const actualizada = await prisma.mascota.update({
    where: { id: mascota.id },
    data: { consentimientoRuta: nombreArchivo, consentimientoFecha: new Date() },
    select: { consentimientoRuta: true, consentimientoFecha: true },
  });

  // Con la referencia ya actualizada, se limpia el archivo anterior.
  const rutaAnterior = mascota.consentimientoRuta
    ? resolverRutaConfinada(CARPETA_CONSENTIMIENTOS, mascota.consentimientoRuta)
    : null;
  if (rutaAnterior) {
    await rm(rutaAnterior, { force: true });
  }

  return {
    reemplazado: mascota.consentimientoRuta !== null,
    consentimiento: mapearEstadoConsentimiento(actualizada),
  };
}

// Ubica el archivo del consentimiento dentro de la carpeta privada para entregarlo de forma autenticada.
export async function obtenerArchivoConsentimiento(mascotaId: number): Promise<ArchivoConsentimiento> {
  const mascota = await obtenerMascotaConsentimiento(mascotaId);
  if (!mascota.consentimientoRuta) {
    throw new NotFoundError('La mascota no tiene un consentimiento informado cargado');
  }

  const tipo = tipoPorExtension(mascota.consentimientoRuta);
  const rutaAbsoluta = resolverRutaConfinada(CARPETA_CONSENTIMIENTOS, mascota.consentimientoRuta);
  if (!tipo || !rutaAbsoluta || !existsSync(rutaAbsoluta)) {
    throw new NotFoundError('El archivo del consentimiento no se encontró en el servidor');
  }

  const definicion = TIPOS_CONSENTIMIENTO[tipo];
  return {
    rutaAbsoluta,
    mime: definicion.mime,
    nombreDescarga: `consentimiento-${textoParaNombreArchivo(mascota.nombre)}-${mascota.id}${definicion.extension}`,
  };
}
