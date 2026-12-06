import { Router } from 'express';
import {
  buscarProductos,
  buscarPropietarios,
  cotizar,
  listar,
  obtener,
  ordenesPendientes,
  registrar,
} from '../controllers/ventas.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { idParamSchema } from '../schemas/comunes.schema.js';
import {
  buscarProductosVentaQuerySchema,
  buscarPropietariosVentaQuerySchema,
  cotizarVentaSchema,
  crearVentaSchema,
  listarVentasQuerySchema,
  ordenesPendientesQuerySchema,
} from '../schemas/ventas.schema.js';

export const ventasRouter = Router();

ventasRouter.use(autenticar, requerirPermiso('ventas.registrar'));

// Las ventas son definitivas: no existen rutas para editarlas ni borrarlas.
ventasRouter.get('/', validarEntrada({ query: listarVentasQuerySchema }), listar);
ventasRouter.post('/', validarEntrada({ body: crearVentaSchema }), registrar);

// Consultas de apoyo de la caja (antes de /:id).
ventasRouter.get('/propietarios', validarEntrada({ query: buscarPropietariosVentaQuerySchema }), buscarPropietarios);
ventasRouter.get('/productos', validarEntrada({ query: buscarProductosVentaQuerySchema }), buscarProductos);
ventasRouter.get('/ordenes-pendientes', validarEntrada({ query: ordenesPendientesQuerySchema }), ordenesPendientes);
ventasRouter.post('/cotizar', validarEntrada({ body: cotizarVentaSchema }), cotizar);

ventasRouter.get('/:id', validarEntrada({ params: idParamSchema }), obtener);
