import { Router } from 'express';
import {
  CAMPO_ARCHIVO_CONSENTIMIENTO,
  CAMPO_FOTO,
  recibirArchivo,
  subidaConsentimiento,
  subidaFotoPrivada,
} from '../config/multer.js';
import { eliminarFotoMascota, subirFotoMascota, verFotoMascota } from '../controllers/fotos.controller.js';
import {
  actualizar,
  cambiarEstado,
  crear,
  descargarConsentimiento,
  estadoConsentimiento,
  listar,
  obtener,
  subirConsentimiento,
} from '../controllers/mascotas.controller.js';
import { historialMascota } from '../controllers/ordenes.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { cambiarEstadoSchema, idParamSchema } from '../schemas/comunes.schema.js';
import {
  actualizarMascotaSchema,
  crearMascotaSchema,
  descargarConsentimientoQuerySchema,
  listarMascotasQuerySchema,
} from '../schemas/mascotas.schema.js';
import { historialQuerySchema } from '../schemas/ordenes.schema.js';

export const mascotasRouter = Router();

// Autenticación y permiso se validan antes de leer cualquier archivo enviado.
mascotasRouter.use(autenticar, requerirPermiso('mascotas.gestionar'));

mascotasRouter.get('/', validarEntrada({ query: listarMascotasQuerySchema }), listar);
mascotasRouter.post('/', validarEntrada({ body: crearMascotaSchema }), crear);
mascotasRouter.get('/:id', validarEntrada({ params: idParamSchema }), obtener);
mascotasRouter.patch(
  '/:id',
  validarEntrada({ params: idParamSchema, body: actualizarMascotaSchema }),
  actualizar,
);
mascotasRouter.patch(
  '/:id/estado',
  validarEntrada({ params: idParamSchema, body: cambiarEstadoSchema }),
  cambiarEstado,
);

// Consentimiento informado (archivo privado, nunca servido de forma estática).
mascotasRouter.get(
  '/:id/consentimiento/estado',
  validarEntrada({ params: idParamSchema }),
  estadoConsentimiento,
);
mascotasRouter.get(
  '/:id/consentimiento',
  validarEntrada({ params: idParamSchema, query: descargarConsentimientoQuerySchema }),
  descargarConsentimiento,
);
mascotasRouter.post(
  '/:id/consentimiento',
  validarEntrada({ params: idParamSchema }),
  ...recibirArchivo(subidaConsentimiento, CAMPO_ARCHIVO_CONSENTIMIENTO),
  subirConsentimiento,
);

// Foto de perfil (archivo privado, nunca servido de forma estática).
mascotasRouter.get('/:id/foto', validarEntrada({ params: idParamSchema }), verFotoMascota);
mascotasRouter.put(
  '/:id/foto',
  validarEntrada({ params: idParamSchema }),
  ...recibirArchivo(subidaFotoPrivada, CAMPO_FOTO),
  subirFotoMascota,
);
mascotasRouter.delete('/:id/foto', validarEntrada({ params: idParamSchema }), eliminarFotoMascota);

// Historial de atenciones (RF-10).
mascotasRouter.get(
  '/:id/historial',
  validarEntrada({ params: idParamSchema, query: historialQuerySchema }),
  historialMascota,
);
