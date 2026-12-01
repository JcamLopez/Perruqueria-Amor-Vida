import type { Request, Response } from 'express';

export function obtenerEstadoSalud(_req: Request, res: Response): void {
  res.status(200).json({
    ok: true,
    servicio: 'perruqueria-amor-y-vida-api',
    mensaje: 'API operativa',
    fecha: new Date().toISOString(),
  });
}
