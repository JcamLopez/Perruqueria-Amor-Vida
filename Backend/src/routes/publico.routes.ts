import { Router } from 'express';
import { catalogo, consultarFidelizacion } from '../controllers/publico.controller.js';
import { limitarConsultaPublica } from '../middlewares/rate-limit.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { consultarFidelizacionSchema } from '../schemas/publico.schema.js';

// Rutas sin autenticación: solo exponen información pensada para el público.
export const publicoRouter = Router();

publicoRouter.get('/catalogo', catalogo);
// El límite va antes de la validación para que los intentos inválidos también cuenten.
// POST: el documento no queda en la URL, los registros ni el historial del navegador.
publicoRouter.post(
  '/fidelizacion/consultar',
  limitarConsultaPublica,
  validarEntrada({ body: consultarFidelizacionSchema }),
  consultarFidelizacion,
);
