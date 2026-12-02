import { Router } from 'express';
import {
  actualizar,
  cambiarEstado,
  crear,
  listar,
  obtener,
} from '../controllers/roles.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { cambiarEstadoSchema, idParamSchema } from '../schemas/comunes.schema.js';
import { actualizarRolSchema, crearRolSchema } from '../schemas/roles.schema.js';

export const rolesRouter = Router();

rolesRouter.use(autenticar, requerirPermiso('roles.gestionar'));

rolesRouter.get('/', listar);
rolesRouter.post('/', validarEntrada({ body: crearRolSchema }), crear);
rolesRouter.get('/:id', validarEntrada({ params: idParamSchema }), obtener);
rolesRouter.patch(
  '/:id',
  validarEntrada({ params: idParamSchema, body: actualizarRolSchema }),
  actualizar,
);
rolesRouter.patch(
  '/:id/estado',
  validarEntrada({ params: idParamSchema, body: cambiarEstadoSchema }),
  cambiarEstado,
);
