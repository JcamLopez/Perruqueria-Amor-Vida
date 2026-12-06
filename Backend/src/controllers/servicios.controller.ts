import type { Request, Response } from 'express';
import type { CambiarEstadoInput } from '../schemas/comunes.schema.js';
import type {
  ActualizarServicioInput,
  CrearServicioInput,
  ListarServiciosQuery,
} from '../schemas/servicios.schema.js';
import * as serviciosService from '../services/servicios.service.js';

export async function listar(req: Request, res: Response): Promise<void> {
  // validate.middleware reemplaza req.query por la consulta ya validada y transformada.
  const consulta = req.query as unknown as ListarServiciosQuery;
  res.status(200).json(await serviciosService.listarServicios(consulta));
}

export async function obtener(req: Request, res: Response): Promise<void> {
  res.status(200).json(await serviciosService.obtenerServicio(Number(req.params.id)));
}

export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json(await serviciosService.crearServicio(req.body as CrearServicioInput));
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  res
    .status(200)
    .json(await serviciosService.actualizarServicio(Number(req.params.id), req.body as ActualizarServicioInput));
}

export async function cambiarEstado(req: Request, res: Response): Promise<void> {
  const { activo } = req.body as CambiarEstadoInput;
  res.status(200).json(await serviciosService.cambiarEstadoServicio(Number(req.params.id), activo));
}

export async function subirImagen(req: Request, res: Response): Promise<void> {
  const resultado = await serviciosService.guardarImagenServicio(Number(req.params.id), req.file);
  res.status(resultado.reemplazada ? 200 : 201).json(resultado);
}

export async function eliminarImagen(req: Request, res: Response): Promise<void> {
  res.status(200).json(await serviciosService.eliminarImagenServicio(Number(req.params.id)));
}
