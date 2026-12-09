import { join } from 'node:path';
import type { RequestHandler } from 'express';
import multer from 'multer';
import { ArchivoInvalidoError } from '../errors/index.js';
import { tipoImagenPorExtension, tipoImagenPorMime, tipoPorExtension, tipoPorMime } from '../utils/archivos.js';
import { env } from './env.js';

export const TAMANO_MAXIMO_CONSENTIMIENTO = 5 * 1024 * 1024; // 5 MB

// Carpeta privada: nunca se expone con express.static.
export const CARPETA_CONSENTIMIENTOS = join(env.UPLOADS_DIR, 'privado', 'consentimientos');

export const CAMPO_ARCHIVO_CONSENTIMIENTO = 'archivo';

// El archivo se recibe en memoria (máx. 5 MB) para validar su contenido real antes de escribir en disco.
// Aquí se filtra por extensión y MIME declarados; la firma binaria se verifica en el servicio.
export const subidaConsentimiento = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: TAMANO_MAXIMO_CONSENTIMIENTO,
    files: 1,
    fields: 0,
  },
  fileFilter: (_req, archivo, callback) => {
    const porExtension = tipoPorExtension(archivo.originalname);
    const porMime = tipoPorMime(archivo.mimetype);
    if (!porExtension || !porMime || porExtension !== porMime) {
      callback(new ArchivoInvalidoError());
      return;
    }
    callback(null, true);
  },
});

// ---------------------------------------------------------------------------
// Imágenes públicas del catálogo
// ---------------------------------------------------------------------------

export const TAMANO_MAXIMO_IMAGEN_CATALOGO = 2 * 1024 * 1024; // 2 MB

// Única carpeta expuesta con express.static (montada en /uploads).
export const CARPETA_PUBLICA = join(env.UPLOADS_DIR, 'publico');
export const CARPETA_IMAGENES_CATALOGO = join(CARPETA_PUBLICA, 'catalogo');
// Prefijo de URL pública con el que se sirven las imágenes del catálogo.
export const URL_IMAGENES_CATALOGO = '/uploads/catalogo';

export const CAMPO_IMAGEN_CATALOGO = 'imagen';

export const subidaImagenCatalogo = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: TAMANO_MAXIMO_IMAGEN_CATALOGO,
    files: 1,
    fields: 0,
  },
  fileFilter: (_req, archivo, callback) => {
    const porExtension = tipoImagenPorExtension(archivo.originalname);
    const porMime = tipoImagenPorMime(archivo.mimetype);
    if (!porExtension || !porMime || porExtension !== porMime) {
      callback(new ArchivoInvalidoError('La imagen no es válida. Solo se aceptan JPG, JPEG, PNG o WEBP'));
      return;
    }
    callback(null, true);
  },
});

// ---------------------------------------------------------------------------
// Fotos privadas (perfil de mascota y foto de cada visita)
// ---------------------------------------------------------------------------

export const TAMANO_MAXIMO_FOTO_PRIVADA = 5 * 1024 * 1024; // 5 MB

// Carpetas privadas: nunca se exponen con express.static; se sirven solo con sesión y permiso.
export const CARPETA_FOTOS_MASCOTAS = join(env.UPLOADS_DIR, 'privado', 'fotos-mascotas');
export const CARPETA_FOTOS_VISITAS = join(env.UPLOADS_DIR, 'privado', 'fotos-visitas');

export const CAMPO_FOTO = 'foto';

export const subidaFotoPrivada = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: TAMANO_MAXIMO_FOTO_PRIVADA,
    files: 1,
    fields: 0,
  },
  fileFilter: (_req, archivo, callback) => {
    const porExtension = tipoImagenPorExtension(archivo.originalname);
    const porMime = tipoImagenPorMime(archivo.mimetype);
    if (!porExtension || !porMime || porExtension !== porMime) {
      callback(new ArchivoInvalidoError('La foto no es válida. Solo se aceptan JPG, JPEG, PNG o WEBP'));
      return;
    }
    callback(null, true);
  },
});

// ---------------------------------------------------------------------------
// Galería pública "Transformaciones y videos" (contenido público del administrador)
// ---------------------------------------------------------------------------

export const TAMANO_MAXIMO_IMAGEN_GALERIA = 5 * 1024 * 1024; // 5 MB

// Dentro de la carpeta pública: se sirve en /uploads/galeria. Nunca comparte carpeta con uploads/privado.
export const CARPETA_IMAGENES_GALERIA = join(CARPETA_PUBLICA, 'galeria');
export const URL_IMAGENES_GALERIA = '/uploads/galeria';

export const CAMPO_IMAGEN_GALERIA = 'imagen_galeria';

export const subidaImagenGaleria = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: TAMANO_MAXIMO_IMAGEN_GALERIA,
    files: 1,
    fields: 0,
  },
  fileFilter: (_req, archivo, callback) => {
    const porExtension = tipoImagenPorExtension(archivo.originalname);
    const porMime = tipoImagenPorMime(archivo.mimetype);
    if (!porExtension || !porMime || porExtension !== porMime) {
      callback(new ArchivoInvalidoError('La imagen no es válida. Solo se aceptan JPG, JPEG, PNG o WEBP'));
      return;
    }
    callback(null, true);
  },
});

// ---------------------------------------------------------------------------
// Muro de ganadores (contenido público del administrador)
// ---------------------------------------------------------------------------

// Misma validación y tamaño que la galería, en una carpeta pública propia (/uploads/ganadores).
export const CARPETA_IMAGENES_GANADORES = join(CARPETA_PUBLICA, 'ganadores');
export const URL_IMAGENES_GANADORES = '/uploads/ganadores';

export const CAMPO_IMAGEN_GANADOR = 'imagen_ganador';

// ---------------------------------------------------------------------------
// Fotos públicas del equipo (se muestran en /agendar)
// ---------------------------------------------------------------------------

export const CARPETA_IMAGENES_TRABAJADORES = join(CARPETA_PUBLICA, 'trabajadores');
export const URL_IMAGENES_TRABAJADORES = '/uploads/trabajadores';

export const CAMPO_FOTO_TRABAJADOR = 'foto_trabajador';

// ---------------------------------------------------------------------------
// Fotos públicas de animales en adopción
// ---------------------------------------------------------------------------

export const CARPETA_IMAGENES_ADOPCION = join(CARPETA_PUBLICA, 'adopcion');
export const URL_IMAGENES_ADOPCION = '/uploads/adopcion';

export const CAMPO_FOTO_ADOPCION = 'foto_adopcion';

// ---------------------------------------------------------------------------
// Portadas de noticias y consejos
// ---------------------------------------------------------------------------

export const CARPETA_IMAGENES_NOTICIAS = join(CARPETA_PUBLICA, 'noticias');
export const URL_IMAGENES_NOTICIAS = '/uploads/noticias';

export const CAMPO_IMAGEN_NOTICIA = 'imagen_noticia';
export const CAMPO_FOTO_NOTICIA = 'foto_noticia';

// Tamaño máximo legible por campo de archivo, para los mensajes de error de multer.
export const LIMITES_POR_CAMPO: Readonly<Record<string, string>> = {
  [CAMPO_ARCHIVO_CONSENTIMIENTO]: '5 MB',
  [CAMPO_IMAGEN_CATALOGO]: '2 MB',
  [CAMPO_FOTO]: '5 MB',
  [CAMPO_IMAGEN_GALERIA]: '5 MB',
  [CAMPO_IMAGEN_GANADOR]: '5 MB',
  [CAMPO_FOTO_TRABAJADOR]: '5 MB',
  [CAMPO_FOTO_ADOPCION]: '5 MB',
  [CAMPO_IMAGEN_NOTICIA]: '5 MB',
  [CAMPO_FOTO_NOTICIA]: '5 MB',
};

// Recibe un único archivo en el campo indicado y deja registrado el campo esperado
// para que error.middleware.ts responda mensajes precisos.
export function recibirArchivo(subida: multer.Multer, campo: string): RequestHandler[] {
  return [
    (_req, res, next) => {
      res.locals.campoArchivo = campo;
      next();
    },
    subida.single(campo),
  ];
}
