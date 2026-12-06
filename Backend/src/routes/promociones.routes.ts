import { Router } from 'express';
import { actualizar, cambiarEstado, crear, listar, obtener } from '../controllers/promociones.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { cambiarEstadoSchema, idParamSchema } from '../schemas/comunes.schema.js';
import {
  actualizarPromocionSchema,
  crearPromocionSchema,
  listarPromocionesQuerySchema,
} from '../schemas/promociones.schema.js';

export const promocionesRouter = Router();

const puedeVer = requerirPermiso('catalogo.ver');
const puedeGestionar = requerirPermiso('promociones.gestionar');

promocionesRouter.use(autenticar);

promocionesRouter.get('/', puedeVer, validarEntrada({ query: listarPromocionesQuerySchema }), listar);
promocionesRouter.get('/:id', puedeVer, validarEntrada({ params: idParamSchema }), obtener);

promocionesRouter.post('/', puedeGestionar, validarEntrada({ body: crearPromocionSchema }), crear);
promocionesRouter.put(
  '/:id',
  puedeGestionar,
  validarEntrada({ params: idParamSchema, body: actualizarPromocionSchema }),
  actualizar,
);
promocionesRouter.patch(
  '/:id/estado',
  puedeGestionar,
  validarEntrada({ params: idParamSchema, body: cambiarEstadoSchema }),
  cambiarEstado,
);
