import { Router } from 'express';
import { CAMPO_FOTO_ADOPCION, recibirArchivo, subidaImagenGaleria } from '../config/multer.js';
import {
  actualizar,
  agregarFoto,
  cambiarEstado,
  crear,
  eliminar,
  eliminarFoto,
  listar,
  obtener,
  reordenar,
  reordenarFotos,
} from '../controllers/adopcion.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { animalAdopcionSchema, estadoAdopcionSchema, fotoAdopcionParamsSchema } from '../schemas/adopcion.schema.js';
import { idParamSchema } from '../schemas/comunes.schema.js';
import { reordenarGaleriaSchema } from '../schemas/galeria.schema.js';

export const adopcionRouter = Router();

// El permiso se valida antes de leer archivos.
adopcionRouter.use(autenticar, requerirPermiso('configuracion.gestionar'));

adopcionRouter.get('/', listar);
adopcionRouter.post('/', validarEntrada({ body: animalAdopcionSchema }), crear);
// Antes de /:id para que "orden" no se lea como identificador.
adopcionRouter.put('/orden', validarEntrada({ body: reordenarGaleriaSchema }), reordenar);
adopcionRouter.get('/:id', validarEntrada({ params: idParamSchema }), obtener);
adopcionRouter.put('/:id', validarEntrada({ params: idParamSchema, body: animalAdopcionSchema }), actualizar);
adopcionRouter.patch('/:id/estado', validarEntrada({ params: idParamSchema, body: estadoAdopcionSchema }), cambiarEstado);
adopcionRouter.delete('/:id', validarEntrada({ params: idParamSchema }), eliminar);
adopcionRouter.post(
  '/:id/fotos',
  validarEntrada({ params: idParamSchema }),
  // Mismo filtro de la galería (JPG/PNG/WEBP, 5 MB), con su propio campo y carpeta.
  ...recibirArchivo(subidaImagenGaleria, CAMPO_FOTO_ADOPCION),
  agregarFoto,
);
adopcionRouter.put(
  '/:id/fotos/orden',
  validarEntrada({ params: idParamSchema, body: reordenarGaleriaSchema }),
  reordenarFotos,
);
adopcionRouter.delete('/:id/fotos/:fotoId', validarEntrada({ params: fotoAdopcionParamsSchema }), eliminarFoto);
