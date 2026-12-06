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
} from '../controllers/paquetes.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { cambiarEstadoSchema, idParamSchema } from '../schemas/comunes.schema.js';
import {
  actualizarPaqueteSchema,
  crearPaqueteSchema,
  listarPaquetesQuerySchema,
} from '../schemas/paquetes.schema.js';

export const paquetesRouter = Router();

const puedeVer = requerirPermiso('catalogo.ver');
const puedeGestionar = requerirPermiso('paquetes.gestionar');

paquetesRouter.use(autenticar);

// Consulta de paquetes.
paquetesRouter.get('/', puedeVer, validarEntrada({ query: listarPaquetesQuerySchema }), listar);
paquetesRouter.get('/:id', puedeVer, validarEntrada({ params: idParamSchema }), obtener);

// Gestión (crear, editar, estado e imagen). El permiso se valida antes de leer cualquier archivo.
paquetesRouter.post('/', puedeGestionar, validarEntrada({ body: crearPaqueteSchema }), crear);
paquetesRouter.put(
  '/:id',
  puedeGestionar,
  validarEntrada({ params: idParamSchema, body: actualizarPaqueteSchema }),
  actualizar,
);
paquetesRouter.patch(
  '/:id/estado',
  puedeGestionar,
  validarEntrada({ params: idParamSchema, body: cambiarEstadoSchema }),
  cambiarEstado,
);
paquetesRouter.post(
  '/:id/imagen',
  puedeGestionar,
  validarEntrada({ params: idParamSchema }),
  ...recibirArchivo(subidaImagenCatalogo, CAMPO_IMAGEN_CATALOGO),
  subirImagen,
);
paquetesRouter.delete('/:id/imagen', puedeGestionar, validarEntrada({ params: idParamSchema }), eliminarImagen);
