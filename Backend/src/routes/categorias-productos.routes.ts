import { Router } from 'express';
import { actualizar, cambiarEstado, crear, listar } from '../controllers/categorias-productos.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirAlgunPermiso, requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import {
  actualizarCategoriaSchema,
  crearCategoriaSchema,
  listarCategoriasQuerySchema,
} from '../schemas/categorias-productos.schema.js';
import { cambiarEstadoSchema, idParamSchema } from '../schemas/comunes.schema.js';

export const categoriasProductosRouter = Router();

// La consulta la usa cualquier perfil de inventario (p. ej. el filtro de la consulta rápida).
const puedeVer = requerirAlgunPermiso('productos.ver', 'productos.gestionar', 'categorias.gestionar');
const puedeGestionar = requerirPermiso('categorias.gestionar');

categoriasProductosRouter.use(autenticar);

categoriasProductosRouter.get('/', puedeVer, validarEntrada({ query: listarCategoriasQuerySchema }), listar);
categoriasProductosRouter.post('/', puedeGestionar, validarEntrada({ body: crearCategoriaSchema }), crear);
categoriasProductosRouter.put(
  '/:id',
  puedeGestionar,
  validarEntrada({ params: idParamSchema, body: actualizarCategoriaSchema }),
  actualizar,
);
categoriasProductosRouter.patch(
  '/:id/estado',
  puedeGestionar,
  validarEntrada({ params: idParamSchema, body: cambiarEstadoSchema }),
  cambiarEstado,
);
