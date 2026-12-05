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
} from '../controllers/servicios.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { cambiarEstadoSchema, idParamSchema } from '../schemas/comunes.schema.js';
import {
  actualizarServicioSchema,
  crearServicioSchema,
  listarServiciosQuerySchema,
} from '../schemas/servicios.schema.js';

export const serviciosRouter = Router();

const puedeVer = requerirPermiso('catalogo.ver');
const puedeGestionar = requerirPermiso('servicios.gestionar');

serviciosRouter.use(autenticar);

// Consulta del catálogo.
serviciosRouter.get('/', puedeVer, validarEntrada({ query: listarServiciosQuerySchema }), listar);
serviciosRouter.get('/:id', puedeVer, validarEntrada({ params: idParamSchema }), obtener);

// Gestión (crear, editar, estado e imagen). El permiso se valida antes de leer cualquier archivo.
serviciosRouter.post('/', puedeGestionar, validarEntrada({ body: crearServicioSchema }), crear);
serviciosRouter.put(
  '/:id',
  puedeGestionar,
  validarEntrada({ params: idParamSchema, body: actualizarServicioSchema }),
  actualizar,
);
serviciosRouter.patch(
  '/:id/estado',
  puedeGestionar,
  validarEntrada({ params: idParamSchema, body: cambiarEstadoSchema }),
  cambiarEstado,
);
serviciosRouter.post(
  '/:id/imagen',
  puedeGestionar,
  validarEntrada({ params: idParamSchema }),
  ...recibirArchivo(subidaImagenCatalogo, CAMPO_IMAGEN_CATALOGO),
  subirImagen,
);
serviciosRouter.delete('/:id/imagen', puedeGestionar, validarEntrada({ params: idParamSchema }), eliminarImagen);
