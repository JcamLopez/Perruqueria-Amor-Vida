import type { Request, Response } from 'express';
import type { CambiarEstadoInput } from '../schemas/comunes.schema.js';
import type {
  ActualizarPaqueteInput,
  CrearPaqueteInput,
  ListarPaquetesQuery,
} from '../schemas/paquetes.schema.js';
import * as paquetesService from '../services/paquetes.service.js';

export async function listar(req: Request, res: Response): Promise<void> {
  // validate.middleware reemplaza req.query por la consulta ya validada y transformada.
  const consulta = req.query as unknown as ListarPaquetesQuery;
  res.status(200).json(await paquetesService.listarPaquetes(consulta));
}

export async function obtener(req: Request, res: Response): Promise<void> {
  res.status(200).json(await paquetesService.obtenerPaquete(Number(req.params.id)));
}

export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json(await paquetesService.crearPaquete(req.body as CrearPaqueteInput));
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  res
    .status(200)
    .json(await paquetesService.actualizarPaquete(Number(req.params.id), req.body as ActualizarPaqueteInput));
}

export async function cambiarEstado(req: Request, res: Response): Promise<void> {
  const { activo } = req.body as CambiarEstadoInput;
  res.status(200).json(await paquetesService.cambiarEstadoPaquete(Number(req.params.id), activo));
}

export async function subirImagen(req: Request, res: Response): Promise<void> {
  const resultado = await paquetesService.guardarImagenPaquete(Number(req.params.id), req.file);
  res.status(resultado.reemplazada ? 200 : 201).json(resultado);
}

export async function eliminarImagen(req: Request, res: Response): Promise<void> {
  res.status(200).json(await paquetesService.eliminarImagenPaquete(Number(req.params.id)));
}
