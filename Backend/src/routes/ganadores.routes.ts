import { Router } from 'express';
import { CAMPO_IMAGEN_GANADOR, recibirArchivo, subidaImagenGaleria } from '../config/multer.js';
import {
  actualizar,
  cambiarEstado,
  crear,
  eliminar,
  eliminarImagen,
  listar,
  obtener,
  reordenar,
  subirImagen,
} from '../controllers/ganadores.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { idParamSchema } from '../schemas/comunes.schema.js';
import { cambiarEstadoPublicacionSchema, reordenarGaleriaSchema } from '../schemas/galeria.schema.js';
import { actualizarGanadorSchema, crearGanadorSchema } from '../schemas/ganadores.schema.js';

export const ganadoresRouter = Router();

// Publicar nombres y fotos de clientes queda en manos del administrador. El permiso se valida antes de leer archivos.
ganadoresRouter.use(autenticar, requerirPermiso('configuracion.gestionar'));

ganadoresRouter.get('/', listar);
ganadoresRouter.post('/', validarEntrada({ body: crearGanadorSchema }), crear);
// Antes de /:id para que "orden" no se lea como identificador.
ganadoresRouter.put('/orden', validarEntrada({ body: reordenarGaleriaSchema }), reordenar);
ganadoresRouter.get('/:id', validarEntrada({ params: idParamSchema }), obtener);
ganadoresRouter.put('/:id', validarEntrada({ params: idParamSchema, body: actualizarGanadorSchema }), actualizar);
ganadoresRouter.patch(
  '/:id/estado',
  validarEntrada({ params: idParamSchema, body: cambiarEstadoPublicacionSchema }),
  cambiarEstado,
);
ganadoresRouter.delete('/:id', validarEntrada({ params: idParamSchema }), eliminar);
ganadoresRouter.post(
  '/:id/imagen',
  validarEntrada({ params: idParamSchema }),
  // Mismo filtro de la galería (JPG/PNG/WEBP, 5 MB), con su propio campo y carpeta.
  ...recibirArchivo(subidaImagenGaleria, CAMPO_IMAGEN_GANADOR),
  subirImagen,
);
ganadoresRouter.delete('/:id/imagen', validarEntrada({ params: idParamSchema }), eliminarImagen);
