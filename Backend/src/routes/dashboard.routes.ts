import { Router } from 'express';
import { alertasInventario, resumen } from '../controllers/dashboard.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { requerirPermiso } from '../middlewares/rbac.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { resumenQuerySchema } from '../schemas/dashboard.schema.js';

export const dashboardRouter = Router();

// Métricas económicas: solo quien tenga la clave de permiso (por defecto, el Administrador).
dashboardRouter.use(autenticar, requerirPermiso('dashboard.ver'));

dashboardRouter.get('/resumen', validarEntrada({ query: resumenQuerySchema }), resumen);
dashboardRouter.get('/alertas-inventario', alertasInventario);
