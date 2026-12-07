import type { Request, Response } from 'express';
import type {
  ActualizarPublicacionInput,
  CambiarEstadoPublicacionInput,
  CampoImagenGaleria,
  CrearPublicacionInput,
  ReordenarGaleriaInput,
} from '../schemas/galeria.schema.js';
import * as galeriaService from '../services/galeria.service.js';

const idDe = (req: Request) => Number(req.params.id);
const campoDe = (req: Request) => req.params.campo as CampoImagenGaleria;

export async function listar(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await galeriaService.listarPublicaciones());
}

export async function obtener(req: Request, res: Response): Promise<void> {
  res.status(200).json(await galeriaService.obtenerPublicacion(idDe(req)));
}

export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json(await galeriaService.crearPublicacion(req.body as CrearPublicacionInput));
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  res.status(200).json(await galeriaService.actualizarPublicacion(idDe(req), req.body as ActualizarPublicacionInput));
}

export async function cambiarEstado(req: Request, res: Response): Promise<void> {
  res
    .status(200)
    .json(await galeriaService.cambiarEstadoPublicacion(idDe(req), req.body as CambiarEstadoPublicacionInput));
}

export async function reordenar(req: Request, res: Response): Promise<void> {
  res.status(200).json(await galeriaService.reordenarPublicaciones(req.body as ReordenarGaleriaInput));
}

export async function eliminar(req: Request, res: Response): Promise<void> {
  await galeriaService.eliminarPublicacion(idDe(req));
  res.status(204).end();
}

export async function subirImagen(req: Request, res: Response): Promise<void> {
  const resultado = await galeriaService.guardarImagen(idDe(req), campoDe(req), req.file);
  res.status(resultado.reemplazada ? 200 : 201).json(resultado.publicacion);
}

export async function eliminarImagen(req: Request, res: Response): Promise<void> {
  res.status(200).json(await galeriaService.eliminarImagen(idDe(req), campoDe(req)));
}
