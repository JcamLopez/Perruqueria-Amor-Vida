import type { Request, Response } from 'express';
import type { ActualizarNegocioInput } from '../schemas/negocio.schema.js';
import * as negocioService from '../services/negocio.service.js';

export async function obtener(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await negocioService.obtenerNegocio());
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  res.status(200).json(await negocioService.actualizarNegocio(req.body as ActualizarNegocioInput));
}
