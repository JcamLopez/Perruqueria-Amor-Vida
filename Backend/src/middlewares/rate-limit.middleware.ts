import { MemoryStore, rateLimit } from 'express-rate-limit';
import { DemasiadasSolicitudesError } from '../errors/index.js';

export const CONSULTAS_POR_VENTANA = 10;
const VENTANA_MS = 10 * 60 * 1000;

// Se exporta para poder reiniciar los contadores en las pruebas.
export const almacenConsultaPublica = new MemoryStore();

// Frena las consultas masivas de documentos en el consultor público (cupo por IP).
// Detrás de un proxy inverso hay que configurar `trust proxy` para que la IP sea la del visitante.
export const limitarConsultaPublica = rateLimit({
  windowMs: VENTANA_MS,
  limit: CONSULTAS_POR_VENTANA,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  store: almacenConsultaPublica,
  handler: (_req, _res, next) => {
    next(new DemasiadasSolicitudesError('Has hecho demasiadas consultas. Espera unos minutos e inténtalo de nuevo.'));
  },
});
