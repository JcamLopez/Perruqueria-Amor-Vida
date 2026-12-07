import { Router } from 'express';
import { actualizar, cambiarEstado, crear, listar, obtener } from '../controllers/propietarios.controller.js';
import { historialPropietario } from '../controllers/ordenes.controller.js';
import { comprasPropietario } from '../controllers/ventas.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirAlgunPermiso, requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { cambiarEstadoSchema, idParamSchema } from '../schemas/comunes.schema.js';
import { historialQuerySchema } from '../schemas/ordenes.schema.js';
import {
  actualizarPropietarioSchema,
  crearPropietarioSchema,
  listarPropietariosQuerySchema,
} from '../schemas/propietarios.schema.js';

const PERMISO_PROPIETARIOS = 'propietarios.gestionar';

export const propietariosRouter = Router();

propietariosRouter.use(autenticar);

// El listado también lo usa el selector de propietario al gestionar mascotas.
propietariosRouter.get(
  '/',
  requerirAlgunPermiso(PERMISO_PROPIETARIOS, 'mascotas.gestionar'),
  validarEntrada({ query: listarPropietariosQuerySchema }),
  listar,
);
propietariosRouter.post(
  '/',
  requerirPermiso(PERMISO_PROPIETARIOS),
  validarEntrada({ body: crearPropietarioSchema }),
  crear,
);
propietariosRouter.get(
  '/:id',
  requerirPermiso(PERMISO_PROPIETARIOS),
  validarEntrada({ params: idParamSchema }),
  obtener,
);
propietariosRouter.patch(
  '/:id',
  requerirPermiso(PERMISO_PROPIETARIOS),
  validarEntrada({ params: idParamSchema, body: actualizarPropietarioSchema }),
  actualizar,
);
propietariosRouter.patch(
  '/:id/estado',
  requerirPermiso(PERMISO_PROPIETARIOS),
  validarEntrada({ params: idParamSchema, body: cambiarEstadoSchema }),
  cambiarEstado,
);

// Historial de atenciones de todas sus mascotas (RF-10).
propietariosRouter.get(
  '/:id/historial',
  requerirPermiso(PERMISO_PROPIETARIOS),
  validarEntrada({ params: idParamSchema, query: historialQuerySchema }),
  historialPropietario,
);

// Compras y pagos registrados a su nombre (RF-10).
propietariosRouter.get(
  '/:id/compras',
  requerirPermiso(PERMISO_PROPIETARIOS),
  validarEntrada({ params: idParamSchema, query: historialQuerySchema }),
  comprasPropietario,
);
