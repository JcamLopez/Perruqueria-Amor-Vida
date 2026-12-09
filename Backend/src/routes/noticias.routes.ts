import { Router } from 'express';
import { CAMPO_FOTO_NOTICIA, CAMPO_IMAGEN_NOTICIA, recibirArchivo, subidaImagenGaleria } from '../config/multer.js';
import * as noticias from '../controllers/noticias.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { idParamSchema } from '../schemas/comunes.schema.js';
import { reordenarGaleriaSchema } from '../schemas/galeria.schema.js';
import { estadoNoticiaSchema, noticiaSchema } from '../schemas/noticias.schema.js';

export const noticiasRouter = Router();

const fotoParamsSchema = idParamSchema.extend({ imagenId: idParamSchema.shape.id });

// El permiso se valida antes de leer archivos.
noticiasRouter.use(autenticar, requerirPermiso('configuracion.gestionar'));

noticiasRouter.get('/', noticias.listar);
noticiasRouter.post('/', validarEntrada({ body: noticiaSchema }), noticias.crear);
// Antes de /:id para que no se lean como identificador.
noticiasRouter.get('/recomendables', noticias.recomendables);
noticiasRouter.put('/orden', validarEntrada({ body: reordenarGaleriaSchema }), noticias.reordenar);
noticiasRouter.get('/:id', validarEntrada({ params: idParamSchema }), noticias.obtener);
noticiasRouter.put('/:id', validarEntrada({ params: idParamSchema, body: noticiaSchema }), noticias.actualizar);
noticiasRouter.patch(
  '/:id/estado',
  validarEntrada({ params: idParamSchema, body: estadoNoticiaSchema }),
  noticias.cambiarEstado,
);
noticiasRouter.delete('/:id', validarEntrada({ params: idParamSchema }), noticias.eliminar);
noticiasRouter.post(
  '/:id/imagen',
  validarEntrada({ params: idParamSchema }),
  // Mismo filtro de la galería (JPG/PNG/WEBP, 5 MB), con su propio campo y carpeta.
  ...recibirArchivo(subidaImagenGaleria, CAMPO_IMAGEN_NOTICIA),
  noticias.subirImagen,
);
noticiasRouter.delete('/:id/imagen', validarEntrada({ params: idParamSchema }), noticias.eliminarImagen);
noticiasRouter.post(
  '/:id/imagenes',
  validarEntrada({ params: idParamSchema }),
  ...recibirArchivo(subidaImagenGaleria, CAMPO_FOTO_NOTICIA),
  noticias.subirFoto,
);
noticiasRouter.put(
  '/:id/imagenes/orden',
  validarEntrada({ params: idParamSchema, body: reordenarGaleriaSchema }),
  noticias.reordenarFotos,
);
noticiasRouter.delete('/:id/imagenes/:imagenId', validarEntrada({ params: fotoParamsSchema }), noticias.eliminarFoto);
