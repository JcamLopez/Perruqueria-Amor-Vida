import { Router } from 'express';
import { obtenerEstadoSalud } from '../controllers/health.controller.js';

export const healthRouter = Router();

healthRouter.get('/health', obtenerEstadoSalud);
