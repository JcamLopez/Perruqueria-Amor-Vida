import type { Request, Response } from 'express';
import type { ConsultarFidelizacionInput } from '../schemas/publico.schema.js';
import { listarAnimalesPublicos } from '../services/adopcion.service.js';
import * as publicoService from '../services/publico.service.js';

export async function catalogo(_req: Request, res: Response): Promise<void> {
  // Precios y disponibilidad en tiempo real.
  res.setHeader('Cache-Control', 'no-cache');
  res.status(200).json(await publicoService.obtenerCatalogo());
}

export async function adopcion(_req: Request, res: Response): Promise<void> {
  res.setHeader('Cache-Control', 'no-cache');
  res.status(200).json(await listarAnimalesPublicos());
}

export async function consultarFidelizacion(req: Request, res: Response): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(await publicoService.consultarFidelizacion(req.body as ConsultarFidelizacionInput));
}

export async function sitemap(_req: Request, res: Response): Promise<void> {
  res.type('application/xml').status(200).send(await publicoService.construirSitemap());
}
