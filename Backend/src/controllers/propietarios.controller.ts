import type { Request, Response } from 'express';
import type { CambiarEstadoInput } from '../schemas/comunes.schema.js';
import type {
  ActualizarPropietarioInput,
  CrearPropietarioInput,
  ListarPropietariosQuery,
} from '../schemas/propietarios.schema.js';
import * as propietariosService from '../services/propietarios.service.js';

export async function listar(req: Request, res: Response): Promise<void> {
  // validate.middleware reemplaza req.query por la consulta ya validada y transformada.
  const consulta = req.query as unknown as ListarPropietariosQuery;
  res.status(200).json(await propietariosService.listarPropietarios(consulta));
}

export async function obtener(req: Request, res: Response): Promise<void> {
  res.status(200).json(await propietariosService.obtenerPropietario(Number(req.params.id)));
}

export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json(await propietariosService.crearPropietario(req.body as CrearPropietarioInput));
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  res
    .status(200)
    .json(
      await propietariosService.actualizarPropietario(Number(req.params.id), req.body as ActualizarPropietarioInput),
    );
}

export async function cambiarEstado(req: Request, res: Response): Promise<void> {
  const { activo } = req.body as CambiarEstadoInput;
  res.status(200).json(await propietariosService.cambiarEstadoPropietario(Number(req.params.id), activo));
}
