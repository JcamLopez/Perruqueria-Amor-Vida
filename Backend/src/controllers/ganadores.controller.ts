import type { Request, Response } from 'express';
import type { CambiarEstadoPublicacionInput, ReordenarGaleriaInput } from '../schemas/galeria.schema.js';
import type { ActualizarGanadorInput, CrearGanadorInput } from '../schemas/ganadores.schema.js';
import * as ganadoresService from '../services/ganadores.service.js';

const idDe = (req: Request) => Number(req.params.id);

export async function listar(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await ganadoresService.listarGanadores());
}

export async function obtener(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ganadoresService.obtenerGanador(idDe(req)));
}

export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json(await ganadoresService.crearGanador(req.body as CrearGanadorInput));
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ganadoresService.actualizarGanador(idDe(req), req.body as ActualizarGanadorInput));
}

export async function cambiarEstado(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ganadoresService.cambiarEstadoGanador(idDe(req), req.body as CambiarEstadoPublicacionInput));
}

export async function reordenar(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ganadoresService.reordenarGanadores(req.body as ReordenarGaleriaInput));
}

export async function eliminar(req: Request, res: Response): Promise<void> {
  await ganadoresService.eliminarGanador(idDe(req));
  res.status(204).end();
}

export async function subirImagen(req: Request, res: Response): Promise<void> {
  const resultado = await ganadoresService.guardarImagen(idDe(req), req.file);
  res.status(resultado.reemplazada ? 200 : 201).json(resultado.ganador);
}

export async function eliminarImagen(req: Request, res: Response): Promise<void> {
  res.status(200).json(await ganadoresService.eliminarImagen(idDe(req)));
}
