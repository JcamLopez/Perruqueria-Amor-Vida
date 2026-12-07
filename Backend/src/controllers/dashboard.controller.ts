import type { Request, Response } from 'express';
import type { ResumenQuery } from '../schemas/dashboard.schema.js';
import * as dashboardService from '../services/dashboard.service.js';

// validate.middleware reemplaza req.query por la consulta ya validada y transformada.
export async function resumen(req: Request, res: Response): Promise<void> {
  res.status(200).json(await dashboardService.obtenerResumen(req.query as unknown as ResumenQuery));
}

export async function alertasInventario(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await dashboardService.obtenerAlertasInventario());
}
