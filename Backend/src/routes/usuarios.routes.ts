import { Router } from 'express';
import {
  actualizar,
  cambiarEstado,
  crear,
  listar,
  obtener,
  restablecerPassword,
} from '../controllers/usuarios.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { cambiarEstadoSchema, idParamSchema } from '../schemas/comunes.schema.js';
import {
  actualizarUsuarioSchema,
  crearUsuarioSchema,
  restablecerPasswordSchema,
} from '../schemas/usuarios.schema.js';

export const usuariosRouter = Router();

usuariosRouter.use(autenticar, requerirPermiso('usuarios.gestionar'));

usuariosRouter.get('/', listar);
usuariosRouter.post('/', validarEntrada({ body: crearUsuarioSchema }), crear);
usuariosRouter.get('/:id', validarEntrada({ params: idParamSchema }), obtener);
usuariosRouter.patch(
  '/:id',
  validarEntrada({ params: idParamSchema, body: actualizarUsuarioSchema }),
  actualizar,
);
usuariosRouter.patch(
  '/:id/estado',
  validarEntrada({ params: idParamSchema, body: cambiarEstadoSchema }),
  cambiarEstado,
);
usuariosRouter.post(
  '/:id/restablecer-password',
  validarEntrada({ params: idParamSchema, body: restablecerPasswordSchema }),
  restablecerPassword,
);
