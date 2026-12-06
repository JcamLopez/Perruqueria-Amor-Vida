import { Router } from 'express';
import {
  actualizar,
  buscarMascotas,
  cambiarEstado,
  catalogo,
  cotizar,
  crear,
  listar,
  obtener,
} from '../controllers/ordenes.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { idParamSchema } from '../schemas/comunes.schema.js';
import {
  actualizarOrdenSchema,
  buscarMascotasOrdenQuerySchema,
  cambiarEstadoOrdenSchema,
  catalogoOrdenQuerySchema,
  cotizarOrdenSchema,
  crearOrdenSchema,
  listarOrdenesQuerySchema,
} from '../schemas/ordenes.schema.js';

export const ordenesRouter = Router();

ordenesRouter.use(autenticar, requerirPermiso('ordenes.gestionar'));

ordenesRouter.get('/', validarEntrada({ query: listarOrdenesQuerySchema }), listar);
ordenesRouter.post('/', validarEntrada({ body: crearOrdenSchema }), crear);

// Consultas de apoyo para armar una orden (antes de /:id).
ordenesRouter.get('/mascotas', validarEntrada({ query: buscarMascotasOrdenQuerySchema }), buscarMascotas);
ordenesRouter.get('/catalogo', validarEntrada({ query: catalogoOrdenQuerySchema }), catalogo);
ordenesRouter.post('/cotizar', validarEntrada({ body: cotizarOrdenSchema }), cotizar);

ordenesRouter.get('/:id', validarEntrada({ params: idParamSchema }), obtener);
ordenesRouter.put('/:id', validarEntrada({ params: idParamSchema, body: actualizarOrdenSchema }), actualizar);
ordenesRouter.patch(
  '/:id/estado',
  validarEntrada({ params: idParamSchema, body: cambiarEstadoOrdenSchema }),
  cambiarEstado,
);
