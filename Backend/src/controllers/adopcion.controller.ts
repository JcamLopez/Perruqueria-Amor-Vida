import type { Request, Response } from 'express';
import type { AnimalAdopcionInput, EstadoAdopcionInput } from '../schemas/adopcion.schema.js';
import type { ReordenarGaleriaInput } from '../schemas/galeria.schema.js';
import * as adopcionService from '../services/adopcion.service.js';

const idDe = (req: Request) => Number(req.params.id);

export async function listar(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await adopcionService.listarAnimales());
}

export async function obtener(req: Request, res: Response): Promise<void> {
  res.status(200).json(await adopcionService.obtenerAnimal(idDe(req)));
}

export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json(await adopcionService.crearAnimal(req.body as AnimalAdopcionInput));
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  res.status(200).json(await adopcionService.actualizarAnimal(idDe(req), req.body as AnimalAdopcionInput));
}

export async function cambiarEstado(req: Request, res: Response): Promise<void> {
  res.status(200).json(await adopcionService.cambiarEstadoAnimal(idDe(req), req.body as EstadoAdopcionInput));
}

export async function reordenar(req: Request, res: Response): Promise<void> {
  res.status(200).json(await adopcionService.reordenarAnimales(req.body as ReordenarGaleriaInput));
}

export async function eliminar(req: Request, res: Response): Promise<void> {
  await adopcionService.eliminarAnimal(idDe(req));
  res.status(204).end();
}

export async function agregarFoto(req: Request, res: Response): Promise<void> {
  res.status(201).json(await adopcionService.agregarFoto(idDe(req), req.file));
}

export async function reordenarFotos(req: Request, res: Response): Promise<void> {
  res.status(200).json(await adopcionService.reordenarFotos(idDe(req), req.body as ReordenarGaleriaInput));
}

export async function eliminarFoto(req: Request, res: Response): Promise<void> {
  res.status(200).json(await adopcionService.eliminarFoto(idDe(req), Number(req.params.fotoId)));
}
