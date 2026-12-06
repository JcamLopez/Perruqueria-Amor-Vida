import type { Request, Response } from 'express';
import type {
  ActualizarCategoriaInput,
  CrearCategoriaInput,
  ListarCategoriasQuery,
} from '../schemas/categorias-productos.schema.js';
import type { CambiarEstadoInput } from '../schemas/comunes.schema.js';
import * as categoriasService from '../services/categorias-productos.service.js';

export async function listar(req: Request, res: Response): Promise<void> {
  // validate.middleware reemplaza req.query por la consulta ya validada y transformada.
  const consulta = req.query as unknown as ListarCategoriasQuery;
  res.status(200).json(await categoriasService.listarCategorias(consulta));
}

export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json(await categoriasService.crearCategoria(req.body as CrearCategoriaInput));
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  res
    .status(200)
    .json(await categoriasService.actualizarCategoria(Number(req.params.id), req.body as ActualizarCategoriaInput));
}

export async function cambiarEstado(req: Request, res: Response): Promise<void> {
  const { activo } = req.body as CambiarEstadoInput;
  res.status(200).json(await categoriasService.cambiarEstadoCategoria(Number(req.params.id), activo));
}
