import { Router } from 'express';
import { gestionar, listar, obtener, resumen } from '../controllers/citas.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { accionCitaSchema, listarCitasQuerySchema } from '../schemas/citas.schema.js';
import { idParamSchema } from '../schemas/comunes.schema.js';

export const citasRouter = Router();

citasRouter.use(autenticar, requerirPermiso('citas.gestionar'));

citasRouter.get('/', validarEntrada({ query: listarCitasQuerySchema }), listar);
// Antes de /:id para que "resumen" no se lea como identificador.
citasRouter.get('/resumen', resumen);
citasRouter.get('/:id', validarEntrada({ params: idParamSchema }), obtener);
citasRouter.patch('/:id', validarEntrada({ params: idParamSchema, body: accionCitaSchema }), gestionar);
