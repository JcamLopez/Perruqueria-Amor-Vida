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

// Solicitudes de cita desde la página pública: cupo propio por IP, separado del consultor.
export const CITAS_POR_VENTANA = 5;
export const almacenCitasPublicas = new MemoryStore();

export const limitarCitasPublicas = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: CITAS_POR_VENTANA,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  store: almacenCitasPublicas,
  handler: (_req, _res, next) => {
    next(
      new DemasiadasSolicitudesError(
        'Ya enviaste varias solicitudes. Espera un rato o escríbenos por WhatsApp para agendar.',
      ),
    );
  },
});

// Vitrina de adopción: se consulta desde la portada y desde /adopcion.
export const ADOPCION_POR_VENTANA = 60;
export const almacenAdopcionPublica = new MemoryStore();

export const limitarAdopcionPublica = rateLimit({
  windowMs: VENTANA_MS,
  limit: ADOPCION_POR_VENTANA,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  store: almacenAdopcionPublica,
  handler: (_req, _res, next) => {
    next(new DemasiadasSolicitudesError('Has hecho demasiadas consultas. Espera unos minutos e inténtalo de nuevo.'));
  },
});

export const NOTICIAS_POR_VENTANA = 60;
export const almacenNoticiasPublicas = new MemoryStore();

export const limitarNoticiasPublicas = rateLimit({
  windowMs: VENTANA_MS,
  limit: NOTICIAS_POR_VENTANA,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  store: almacenNoticiasPublicas,
  handler: (_req, _res, next) => {
    next(new DemasiadasSolicitudesError('Has hecho demasiadas consultas. Espera unos minutos e inténtalo de nuevo.'));
  },
});
