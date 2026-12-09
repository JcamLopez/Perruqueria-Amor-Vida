import type { Request, Response } from 'express';
import type { ReordenarGaleriaInput } from '../schemas/galeria.schema.js';
import type { EstadoNoticiaInput, ListarNoticiasPublicasQuery, NoticiaInput } from '../schemas/noticias.schema.js';
import * as noticiasService from '../services/noticias.service.js';

const idDe = (req: Request) => Number(req.params.id);

export async function listar(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await noticiasService.listarNoticias());
}

export async function recomendables(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await noticiasService.listarRecomendables());
}

export async function obtener(req: Request, res: Response): Promise<void> {
  res.status(200).json(await noticiasService.obtenerNoticia(idDe(req)));
}

export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json(await noticiasService.crearNoticia(req.body as NoticiaInput));
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  res.status(200).json(await noticiasService.actualizarNoticia(idDe(req), req.body as NoticiaInput));
}

export async function cambiarEstado(req: Request, res: Response): Promise<void> {
  res.status(200).json(await noticiasService.cambiarEstadoNoticia(idDe(req), req.body as EstadoNoticiaInput));
}

export async function reordenar(req: Request, res: Response): Promise<void> {
  res.status(200).json(await noticiasService.reordenarNoticias(req.body as ReordenarGaleriaInput));
}

export async function eliminar(req: Request, res: Response): Promise<void> {
  await noticiasService.eliminarNoticia(idDe(req));
  res.status(204).end();
}

export async function subirImagen(req: Request, res: Response): Promise<void> {
  const resultado = await noticiasService.guardarPortada(idDe(req), req.file);
  res.status(resultado.reemplazada ? 200 : 201).json(resultado.noticia);
}

export async function eliminarImagen(req: Request, res: Response): Promise<void> {
  res.status(200).json(await noticiasService.eliminarPortada(idDe(req)));
}

export async function subirFoto(req: Request, res: Response): Promise<void> {
  res.status(201).json(await noticiasService.agregarFoto(idDe(req), req.file));
}

export async function reordenarFotos(req: Request, res: Response): Promise<void> {
  res.status(200).json(await noticiasService.reordenarFotos(idDe(req), req.body as ReordenarGaleriaInput));
}

export async function eliminarFoto(req: Request, res: Response): Promise<void> {
  res.status(200).json(await noticiasService.eliminarFoto(idDe(req), Number(req.params.imagenId)));
}

export async function listarPublicas(req: Request, res: Response): Promise<void> {
  res.setHeader('Cache-Control', 'no-cache');
  const consulta = req.query as unknown as ListarNoticiasPublicasQuery;
  res.status(200).json(await noticiasService.listarNoticiasPublicas(consulta));
}

export async function obtenerPublica(req: Request, res: Response): Promise<void> {
  res.setHeader('Cache-Control', 'no-cache');
  res.status(200).json(await noticiasService.obtenerNoticiaPublica(String(req.params.slug)));
}
