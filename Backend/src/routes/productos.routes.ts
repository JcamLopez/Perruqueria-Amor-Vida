import { Router } from 'express';
import { CAMPO_IMAGEN_CATALOGO, recibirArchivo, subidaImagenCatalogo } from '../config/multer.js';
import {
  actualizar,
  cambiarEstado,
  crear,
  eliminarImagen,
  listar,
  obtener,
  subirImagen,
} from '../controllers/productos.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirAlgunPermiso, requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { cambiarEstadoSchema, idParamSchema } from '../schemas/comunes.schema.js';
import {
  actualizarProductoSchema,
  crearProductoSchema,
  listarProductosQuerySchema,
} from '../schemas/productos.schema.js';

export const productosRouter = Router();

const puedeConsultar = requerirAlgunPermiso('productos.ver', 'productos.gestionar');
// El listado también alimenta el selector de productos de las promociones.
const puedeListar = requerirAlgunPermiso('productos.ver', 'productos.gestionar', 'promociones.gestionar');
const puedeGestionar = requerirPermiso('productos.gestionar');

productosRouter.use(autenticar);

productosRouter.get('/', puedeListar, validarEntrada({ query: listarProductosQuerySchema }), listar);
productosRouter.get('/:id', puedeConsultar, validarEntrada({ params: idParamSchema }), obtener);

// Gestión. El permiso se valida antes de leer cualquier archivo.
productosRouter.post('/', puedeGestionar, validarEntrada({ body: crearProductoSchema }), crear);
productosRouter.put(
  '/:id',
  puedeGestionar,
  validarEntrada({ params: idParamSchema, body: actualizarProductoSchema }),
  actualizar,
);
productosRouter.patch(
  '/:id/estado',
  puedeGestionar,
  validarEntrada({ params: idParamSchema, body: cambiarEstadoSchema }),
  cambiarEstado,
);
productosRouter.post(
  '/:id/imagen',
  puedeGestionar,
  validarEntrada({ params: idParamSchema }),
  ...recibirArchivo(subidaImagenCatalogo, CAMPO_IMAGEN_CATALOGO),
  subirImagen,
);
productosRouter.delete('/:id/imagen', puedeGestionar, validarEntrada({ params: idParamSchema }), eliminarImagen);
