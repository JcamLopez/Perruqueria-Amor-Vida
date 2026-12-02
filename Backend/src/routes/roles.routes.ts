import { Router } from 'express';
import {
  actualizar,
  cambiarEstado,
  crear,
  listar,
  obtener,
} from '../controllers/roles.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirAlgunPermiso, requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { cambiarEstadoSchema, idParamSchema } from '../schemas/comunes.schema.js';
import { actualizarRolSchema, crearRolSchema } from '../schemas/roles.schema.js';

export const rolesRouter = Router();

const gestionarRoles = requerirPermiso('roles.gestionar');

rolesRouter.use(autenticar);

// El listado también lo necesita quien gestiona usuarios, para elegir el rol a asignar.
rolesRouter.get('/', requerirAlgunPermiso('roles.gestionar', 'usuarios.gestionar'), listar);
rolesRouter.post('/', gestionarRoles, validarEntrada({ body: crearRolSchema }), crear);
rolesRouter.get('/:id', gestionarRoles, validarEntrada({ params: idParamSchema }), obtener);
rolesRouter.patch(
  '/:id',
  gestionarRoles,
  validarEntrada({ params: idParamSchema, body: actualizarRolSchema }),
  actualizar,
);
rolesRouter.patch(
  '/:id/estado',
  gestionarRoles,
  validarEntrada({ params: idParamSchema, body: cambiarEstadoSchema }),
  cambiarEstado,
);
