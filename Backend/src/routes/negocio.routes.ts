import { Router } from 'express';
import { actualizar, obtener } from '../controllers/negocio.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { actualizarNegocioSchema } from '../schemas/negocio.schema.js';

export const negocioRouter = Router();

negocioRouter.use(autenticar, requerirPermiso('configuracion.gestionar'));

negocioRouter.get('/', obtener);
negocioRouter.put('/', validarEntrada({ body: actualizarNegocioSchema }), actualizar);
