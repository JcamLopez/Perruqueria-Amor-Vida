import type { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/index.js';
import type { CambiarEstadoInput } from '../schemas/comunes.schema.js';
import type {
  ActualizarProductoInput,
  CrearProductoInput,
  ListarProductosQuery,
} from '../schemas/productos.schema.js';
import * as productosService from '../services/productos.service.js';

function rolDeLaSesion(req: Request): number {
  if (!req.usuario) {
    throw new UnauthorizedError();
  }
  return req.usuario.rolId;
}

export async function listar(req: Request, res: Response): Promise<void> {
  // validate.middleware reemplaza req.query por la consulta ya validada y transformada.
  const consulta = req.query as unknown as ListarProductosQuery;
  res.status(200).json(await productosService.listarProductos(consulta, rolDeLaSesion(req)));
}

export async function obtener(req: Request, res: Response): Promise<void> {
  res.status(200).json(await productosService.obtenerProducto(Number(req.params.id), rolDeLaSesion(req)));
}

export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json(await productosService.crearProducto(req.body as CrearProductoInput));
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  res
    .status(200)
    .json(await productosService.actualizarProducto(Number(req.params.id), req.body as ActualizarProductoInput));
}

export async function cambiarEstado(req: Request, res: Response): Promise<void> {
  const { activo } = req.body as CambiarEstadoInput;
  res.status(200).json(await productosService.cambiarEstadoProducto(Number(req.params.id), activo));
}

export async function subirImagen(req: Request, res: Response): Promise<void> {
  const resultado = await productosService.guardarImagenProducto(Number(req.params.id), req.file);
  res.status(resultado.reemplazada ? 200 : 201).json(resultado);
}

export async function eliminarImagen(req: Request, res: Response): Promise<void> {
  res.status(200).json(await productosService.eliminarImagenProducto(Number(req.params.id)));
}
