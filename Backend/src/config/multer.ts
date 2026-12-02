import { join } from 'node:path';
import multer from 'multer';
import { ArchivoInvalidoError } from '../errors/index.js';
import { tipoPorExtension, tipoPorMime } from '../utils/archivos.js';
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
