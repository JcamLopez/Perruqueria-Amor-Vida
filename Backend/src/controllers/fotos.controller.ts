import type { Request, Response } from 'express';
import * as fotosService from '../services/fotos.service.js';
import { enviarArchivoPrivado } from '../utils/entrega.js';

// Entrega una foto privada: nunca la guardan cachés compartidas y el navegador no adivina el tipo.
function enviarFoto(res: Response, archivo: fotosService.ArchivoFoto): void {
  res.setHeader('Content-Type', archivo.mime);
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  enviarArchivoPrivado(res, archivo);
}

export async function verFotoMascota(req: Request, res: Response): Promise<void> {
  enviarFoto(res, await fotosService.obtenerArchivoFotoMascota(Number(req.params.id)));
}

export async function subirFotoMascota(req: Request, res: Response): Promise<void> {
  const resultado = await fotosService.guardarFotoMascota(Number(req.params.id), req.file);
  res.status(resultado.reemplazada ? 200 : 201).json(resultado);
}

export async function eliminarFotoMascota(req: Request, res: Response): Promise<void> {
  await fotosService.eliminarFotoMascota(Number(req.params.id));
  res.status(204).end();
}

export async function verFotoVisita(req: Request, res: Response): Promise<void> {
  enviarFoto(res, await fotosService.obtenerArchivoFotoVisita(Number(req.params.id)));
}

export async function subirFotoVisita(req: Request, res: Response): Promise<void> {
  const resultado = await fotosService.guardarFotoVisita(Number(req.params.id), req.file);
  res.status(resultado.reemplazada ? 200 : 201).json(resultado);
}

export async function eliminarFotoVisita(req: Request, res: Response): Promise<void> {
  await fotosService.eliminarFotoVisita(Number(req.params.id));
  res.status(204).end();
}
