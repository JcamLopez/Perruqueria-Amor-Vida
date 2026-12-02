import { Router } from 'express';
import { listar } from '../controllers/permisos.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';

export const permisosRouter = Router();

permisosRouter.use(autenticar, requerirPermiso('roles.gestionar'));
permisosRouter.get('/', listar);
