import type { Request, Response } from 'express';
import { listarPermisos } from '../services/permisos.service.js';

export async function listar(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await listarPermisos());
}
