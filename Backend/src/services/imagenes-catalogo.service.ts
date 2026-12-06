import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CAMPO_IMAGEN_CATALOGO, CARPETA_IMAGENES_CATALOGO } from '../config/multer.js';
import { ArchivoInvalidoError, ValidationError } from '../errors/index.js';
import {
  generarNombreImagen,
  resolverRutaConfinada,
  tipoImagenPorContenido,
  tipoImagenPorExtension,
} from '../utils/archivos.js';

// Imágenes públicas del catálogo, compartidas por servicios y paquetes.

// Datos mínimos del archivo recibido por multer (en memoria).
export interface ImagenRecibida {
  originalname: string;
  buffer: Buffer;
}

export function exigirImagen(archivo: ImagenRecibida | undefined, elemento: string): ImagenRecibida {
  if (!archivo) {
    throw new ValidationError(`Debes adjuntar la imagen del ${elemento}`, [
      { campo: CAMPO_IMAGEN_CATALOGO, mensaje: 'Selecciona una imagen JPG, JPEG, PNG o WEBP' },
    ]);
  }
  return archivo;
}

// Valida el contenido real y escribe la imagen con un nombre generado en el servidor.
export async function escribirImagenCatalogo(prefijo: string, archivo: ImagenRecibida): Promise<string> {
  // El contenido real debe coincidir con la extensión declarada (multer ya filtró extensión y MIME).
  const tipoDeclarado = tipoImagenPorExtension(archivo.originalname);
  const tipoReal = tipoImagenPorContenido(archivo.buffer);
  if (!tipoReal || tipoReal !== tipoDeclarado) {
    throw new ArchivoInvalidoError(
      'El contenido del archivo no corresponde a una imagen JPG, PNG o WEBP válida o no coincide con su extensión',
    );
  }

  await mkdir(CARPETA_IMAGENES_CATALOGO, { recursive: true });
  const nombreArchivo = generarNombreImagen(prefijo, tipoReal);
  await writeFile(join(CARPETA_IMAGENES_CATALOGO, nombreArchivo), archivo.buffer, { flag: 'wx' });
  return nombreArchivo;
}

export async function eliminarImagenCatalogo(nombreArchivo: string | null): Promise<void> {
  const ruta = nombreArchivo ? resolverRutaConfinada(CARPETA_IMAGENES_CATALOGO, nombreArchivo) : null;
  if (ruta) {
    await rm(ruta, { force: true });
  }
}
