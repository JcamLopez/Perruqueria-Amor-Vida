import { Router } from 'express';
import { CAMPO_FOTO_TRABAJADOR, recibirArchivo, subidaImagenGaleria } from '../config/multer.js';
import {
  actualizar,
  actualizarHorario,
  cambiarEstado,
  crear,
  eliminarFoto,
  listar,
  obtener,
  restablecerPassword,
  subirFoto,
  usuariosDisponibles,
  vincular,
} from '../controllers/trabajadores.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { cambiarEstadoSchema, idParamSchema } from '../schemas/comunes.schema.js';
import {
  actualizarHorarioSchema,
  actualizarTrabajadorSchema,
  crearTrabajadorSchema,
  restablecerPasswordTrabajadorSchema,
  vincularTrabajadorSchema,
} from '../schemas/trabajadores.schema.js';

export const trabajadoresRouter = Router();

// Crear cuentas y ver datos personales del equipo es de quien administra usuarios.
trabajadoresRouter.use(autenticar, requerirPermiso('usuarios.gestionar'));

trabajadoresRouter.get('/', listar);
trabajadoresRouter.post('/', validarEntrada({ body: crearTrabajadorSchema }), crear);
// Antes de /:id para que no se lean como identificador.
trabajadoresRouter.get('/usuarios-disponibles', usuariosDisponibles);
trabajadoresRouter.post('/vincular', validarEntrada({ body: vincularTrabajadorSchema }), vincular);
trabajadoresRouter.get('/:id', validarEntrada({ params: idParamSchema }), obtener);
trabajadoresRouter.put('/:id', validarEntrada({ params: idParamSchema, body: actualizarTrabajadorSchema }), actualizar);
trabajadoresRouter.put(
  '/:id/horario',
  validarEntrada({ params: idParamSchema, body: actualizarHorarioSchema }),
  actualizarHorario,
);
trabajadoresRouter.patch('/:id/estado', validarEntrada({ params: idParamSchema, body: cambiarEstadoSchema }), cambiarEstado);
trabajadoresRouter.post(
  '/:id/restablecer-password',
  validarEntrada({ params: idParamSchema, body: restablecerPasswordTrabajadorSchema }),
  restablecerPassword,
);
trabajadoresRouter.post(
  '/:id/foto',
  validarEntrada({ params: idParamSchema }),
  ...recibirArchivo(subidaImagenGaleria, CAMPO_FOTO_TRABAJADOR),
  subirFoto,
);
trabajadoresRouter.delete('/:id/foto', validarEntrada({ params: idParamSchema }), eliminarFoto);
