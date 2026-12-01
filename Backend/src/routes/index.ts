import { Router } from 'express';
import { healthRouter } from './health.routes.js';

// Todas las rutas de la API se montan bajo /api desde app.ts.
export const apiRouter = Router();

apiRouter.use(healthRouter);
