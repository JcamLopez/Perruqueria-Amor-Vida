import { Router } from 'express';
import {
  actualizarCampana,
  buscarPropietarios,
  cambiarEstadoCampana,
  crearCampana,
  listarCampanas,
  listarRedenciones,
  obtenerCampana,
  obtenerProgreso,
  redimir,
} from '../controllers/fidelizacion.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirAlgunPermiso, requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { cambiarEstadoSchema, idParamSchema } from '../schemas/comunes.schema.js';
import {
  actualizarCampanaSchema,
  buscarPropietariosFidelizacionQuerySchema,
  crearCampanaSchema,
  listarCampanasQuerySchema,
  listarRedencionesQuerySchema,
  progresoQuerySchema,
  propietarioIdParamSchema,
  redimirSchema,
} from '../schemas/fidelizacion.schema.js';

export const fidelizacionRouter = Router();

// Consultar progreso y premios: quien gestiona campañas o entrega premios.
const puedeConsultar = requerirAlgunPermiso('fidelizacion.gestionar', 'fidelizacion.redimir');
const puedeGestionar = requerirPermiso('fidelizacion.gestionar');
const puedeRedimir = requerirPermiso('fidelizacion.redimir');

fidelizacionRouter.use(autenticar);

fidelizacionRouter.get('/campanas', puedeConsultar, validarEntrada({ query: listarCampanasQuerySchema }), listarCampanas);
fidelizacionRouter.get('/campanas/:id', puedeConsultar, validarEntrada({ params: idParamSchema }), obtenerCampana);
fidelizacionRouter.post('/campanas', puedeGestionar, validarEntrada({ body: crearCampanaSchema }), crearCampana);
fidelizacionRouter.put(
  '/campanas/:id',
  puedeGestionar,
  validarEntrada({ params: idParamSchema, body: actualizarCampanaSchema }),
  actualizarCampana,
);
fidelizacionRouter.patch(
  '/campanas/:id/estado',
  puedeGestionar,
  validarEntrada({ params: idParamSchema, body: cambiarEstadoSchema }),
  cambiarEstadoCampana,
);

// Búsqueda de clientes para consultar su progreso (no exige permisos de propietarios).
fidelizacionRouter.get(
  '/propietarios',
  puedeConsultar,
  validarEntrada({ query: buscarPropietariosFidelizacionQuerySchema }),
  buscarPropietarios,
);
fidelizacionRouter.get(
  '/progreso/:propietarioId',
  puedeConsultar,
  validarEntrada({ params: propietarioIdParamSchema, query: progresoQuerySchema }),
  obtenerProgreso,
);

fidelizacionRouter.get('/redenciones', puedeConsultar, validarEntrada({ query: listarRedencionesQuerySchema }), listarRedenciones);
fidelizacionRouter.post('/redenciones', puedeRedimir, validarEntrada({ body: redimirSchema }), redimir);
