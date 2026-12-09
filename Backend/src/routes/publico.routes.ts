import { Router } from 'express';
import { crearPublica, trabajadoresPublicos } from '../controllers/citas.controller.js';
import { adopcion, catalogo, consultarFidelizacion } from '../controllers/publico.controller.js';
import { limitarAdopcionPublica, limitarCitasPublicas, limitarConsultaPublica } from '../middlewares/rate-limit.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { crearCitaPublicaSchema } from '../schemas/citas.schema.js';
import { consultarFidelizacionSchema } from '../schemas/publico.schema.js';

// Rutas sin autenticación: solo exponen información pensada para el público.
export const publicoRouter = Router();

publicoRouter.get('/catalogo', catalogo);
publicoRouter.get('/adopcion', limitarAdopcionPublica, adopcion);
// El límite va antes de la validación para que los intentos inválidos también cuenten.
// POST: el documento no queda en la URL, los registros ni el historial del navegador.
publicoRouter.post(
  '/fidelizacion/consultar',
  limitarConsultaPublica,
  validarEntrada({ body: consultarFidelizacionSchema }),
  consultarFidelizacion,
);
// Solo escritura: crea la solicitud y devuelve su resumen. El límite cuenta también los intentos inválidos.
publicoRouter.post('/citas', limitarCitasPublicas, validarEntrada({ body: crearCitaPublicaSchema }), crearPublica);
// Agenda: perfil visible del equipo y días que atiende (nunca horas, citas ni datos privados).
publicoRouter.get('/trabajadores', trabajadoresPublicos);
