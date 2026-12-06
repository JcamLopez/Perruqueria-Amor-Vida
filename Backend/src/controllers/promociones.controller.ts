import type { Request, Response } from 'express';
import type { CambiarEstadoInput } from '../schemas/comunes.schema.js';
import type {
  ActualizarPromocionInput,
  CrearPromocionInput,
  ListarPromocionesQuery,
} from '../schemas/promociones.schema.js';
import * as promocionesService from '../services/promociones.service.js';

export async function listar(req: Request, res: Response): Promise<void> {
  // validate.middleware reemplaza req.query por la consulta ya validada y transformada.
  const consulta = req.query as unknown as ListarPromocionesQuery;
  res.status(200).json(await promocionesService.listarPromociones(consulta));
}

export async function obtener(req: Request, res: Response): Promise<void> {
  res.status(200).json(await promocionesService.obtenerPromocion(Number(req.params.id)));
}

export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json(await promocionesService.crearPromocion(req.body as CrearPromocionInput));
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  res
    .status(200)
    .json(await promocionesService.actualizarPromocion(Number(req.params.id), req.body as ActualizarPromocionInput));
}

export async function cambiarEstado(req: Request, res: Response): Promise<void> {
  const { activo } = req.body as CambiarEstadoInput;
  res.status(200).json(await promocionesService.cambiarEstadoPromocion(Number(req.params.id), activo));
}
