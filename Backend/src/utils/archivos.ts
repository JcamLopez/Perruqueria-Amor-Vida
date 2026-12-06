import { randomUUID } from 'node:crypto';
import { basename, extname, resolve, sep } from 'node:path';

export type TipoArchivoConsentimiento = 'pdf' | 'jpg' | 'png';

interface DefinicionTipo {
  mime: string;
  extension: string;
  // Firma binaria ("números mágicos") con la que debe comenzar el contenido real.
  firma: readonly number[];
}

export const TIPOS_CONSENTIMIENTO: Readonly<Record<TipoArchivoConsentimiento, DefinicionTipo>> = {
  pdf: { mime: 'application/pdf', extension: '.pdf', firma: [0x25, 0x50, 0x44, 0x46, 0x2d] }, // %PDF-
  jpg: { mime: 'image/jpeg', extension: '.jpg', firma: [0xff, 0xd8, 0xff] },
  png: { mime: 'image/png', extension: '.png', firma: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
};

const TIPO_POR_EXTENSION: Readonly<Record<string, TipoArchivoConsentimiento>> = {
  '.pdf': 'pdf',
  '.jpg': 'jpg',
  '.jpeg': 'jpg',
  '.png': 'png',
};

const TIPO_POR_MIME: Readonly<Record<string, TipoArchivoConsentimiento>> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
};

// Tipo según la extensión de un nombre de archivo (sin distinguir mayúsculas).
export function tipoPorExtension(nombreArchivo: string): TipoArchivoConsentimiento | null {
  return TIPO_POR_EXTENSION[extname(nombreArchivo).toLowerCase()] ?? null;
}

// Tipo según el MIME declarado por el cliente.
export function tipoPorMime(mime: string): TipoArchivoConsentimiento | null {
  return TIPO_POR_MIME[mime.toLowerCase()] ?? null;
}

// Tipo según el contenido real del archivo (sus primeros bytes).
export function tipoPorContenido(contenido: Uint8Array): TipoArchivoConsentimiento | null {
  for (const [tipo, definicion] of Object.entries(TIPOS_CONSENTIMIENTO) as Array<
    [TipoArchivoConsentimiento, DefinicionTipo]
  >) {
    const coincide =
      contenido.length >= definicion.firma.length &&
      definicion.firma.every((byte, indice) => contenido[indice] === byte);
    if (coincide) {
      return tipo;
    }
  }
  return null;
}

// Nombre generado en el servidor; nunca se reutiliza el nombre original del cliente.
export function generarNombreSeguro(prefijo: string, tipo: TipoArchivoConsentimiento): string {
  return `${prefijo}-${randomUUID()}${TIPOS_CONSENTIMIENTO[tipo].extension}`;
}

// Resuelve un nombre de archivo guardado dentro de la carpeta base.
// Devuelve null si el nombre intenta salir de la carpeta (path traversal) o no es un nombre simple.
export function resolverRutaConfinada(carpetaBase: string, nombreArchivo: string): string | null {
  if (nombreArchivo.length === 0 || basename(nombreArchivo) !== nombreArchivo) {
    return null;
  }
  const base = resolve(carpetaBase);
  const ruta = resolve(base, nombreArchivo);
  return ruta.startsWith(base + sep) ? ruta : null;
}

// Convierte un texto en un fragmento seguro para nombres de descarga ("Señor Bigotes" → "senor-bigotes").
export function textoParaNombreArchivo(texto: string): string {
  const limpio = texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return limpio === '' ? 'mascota' : limpio;
}

// ---------------------------------------------------------------------------
// Imágenes públicas del catálogo (servicios, paquetes, productos)
// ---------------------------------------------------------------------------

export type TipoImagenCatalogo = 'jpg' | 'png' | 'webp';

interface DefinicionImagen {
  mime: string;
  extension: string;
  // Verifica la firma binaria del contenido real.
  coincide: (contenido: Uint8Array) => boolean;
}

function empiezaCon(contenido: Uint8Array, firma: readonly number[], desde = 0): boolean {
  return (
    contenido.length >= desde + firma.length && firma.every((byte, indice) => contenido[desde + indice] === byte)
  );
}

export const TIPOS_IMAGEN_CATALOGO: Readonly<Record<TipoImagenCatalogo, DefinicionImagen>> = {
  jpg: { mime: 'image/jpeg', extension: '.jpg', coincide: (c) => empiezaCon(c, [0xff, 0xd8, 0xff]) },
  png: {
    mime: 'image/png',
    extension: '.png',
    coincide: (c) => empiezaCon(c, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  },
  // WEBP: "RIFF" + tamaño (4 bytes) + "WEBP".
  webp: {
    mime: 'image/webp',
    extension: '.webp',
    coincide: (c) => empiezaCon(c, [0x52, 0x49, 0x46, 0x46]) && empiezaCon(c, [0x57, 0x45, 0x42, 0x50], 8),
  },
};

const IMAGEN_POR_EXTENSION: Readonly<Record<string, TipoImagenCatalogo>> = {
  '.jpg': 'jpg',
  '.jpeg': 'jpg',
  '.png': 'png',
  '.webp': 'webp',
};

const IMAGEN_POR_MIME: Readonly<Record<string, TipoImagenCatalogo>> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export function tipoImagenPorExtension(nombreArchivo: string): TipoImagenCatalogo | null {
  return IMAGEN_POR_EXTENSION[extname(nombreArchivo).toLowerCase()] ?? null;
}

export function tipoImagenPorMime(mime: string): TipoImagenCatalogo | null {
  return IMAGEN_POR_MIME[mime.toLowerCase()] ?? null;
}

export function tipoImagenPorContenido(contenido: Uint8Array): TipoImagenCatalogo | null {
  for (const [tipo, definicion] of Object.entries(TIPOS_IMAGEN_CATALOGO) as Array<
    [TipoImagenCatalogo, DefinicionImagen]
  >) {
    if (definicion.coincide(contenido)) {
      return tipo;
    }
  }
  return null;
}

export function generarNombreImagen(prefijo: string, tipo: TipoImagenCatalogo): string {
  return `${prefijo}-${randomUUID()}${TIPOS_IMAGEN_CATALOGO[tipo].extension}`;
}
