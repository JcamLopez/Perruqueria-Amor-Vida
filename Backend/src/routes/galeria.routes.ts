import { Router } from 'express';
import { CAMPO_IMAGEN_GALERIA, recibirArchivo, subidaImagenGaleria } from '../config/multer.js';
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
} from '../controllers/galeria.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { idParamSchema } from '../schemas/comunes.schema.js';
import {
  actualizarPublicacionSchema,
  cambiarEstadoPublicacionSchema,
  crearPublicacionSchema,
  imagenGaleriaParamsSchema,
  reordenarGaleriaSchema,
} from '../schemas/galeria.schema.js';

export const galeriaRouter = Router();

// Solo el Administrador (configuración del negocio). El permiso se valida antes de leer archivos.
galeriaRouter.use(autenticar, requerirPermiso('configuracion.gestionar'));

galeriaRouter.get('/', listar);
galeriaRouter.post('/', validarEntrada({ body: crearPublicacionSchema }), crear);
// Antes de /:id para que "orden" no se lea como identificador.
galeriaRouter.put('/orden', validarEntrada({ body: reordenarGaleriaSchema }), reordenar);
galeriaRouter.get('/:id', validarEntrada({ params: idParamSchema }), obtener);
galeriaRouter.put('/:id', validarEntrada({ params: idParamSchema, body: actualizarPublicacionSchema }), actualizar);
galeriaRouter.patch(
  '/:id/estado',
  validarEntrada({ params: idParamSchema, body: cambiarEstadoPublicacionSchema }),
  cambiarEstado,
);
galeriaRouter.delete('/:id', validarEntrada({ params: idParamSchema }), eliminar);
galeriaRouter.post(
  '/:id/imagen/:campo',
  validarEntrada({ params: imagenGaleriaParamsSchema }),
  ...recibirArchivo(subidaImagenGaleria, CAMPO_IMAGEN_GALERIA),
  subirImagen,
);
galeriaRouter.delete('/:id/imagen/:campo', validarEntrada({ params: imagenGaleriaParamsSchema }), eliminarImagen);
