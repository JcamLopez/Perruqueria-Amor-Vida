import type { Request, Response } from 'express';
import type { ActualizarRolInput, CrearRolInput } from '../schemas/roles.schema.js';
import type { CambiarEstadoInput } from '../schemas/comunes.schema.js';
import * as rolesService from '../services/roles.service.js';

export async function listar(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await rolesService.listarRoles());
}

export async function obtener(req: Request, res: Response): Promise<void> {
  res.status(200).json(await rolesService.obtenerRol(Number(req.params.id)));
}

export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json(await rolesService.crearRol(req.body as CrearRolInput));
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  res
    .status(200)
    .json(await rolesService.actualizarRol(Number(req.params.id), req.body as ActualizarRolInput));
}

export async function cambiarEstado(req: Request, res: Response): Promise<void> {
  const { activo } = req.body as CambiarEstadoInput;
  res.status(200).json(await rolesService.cambiarEstadoRol(Number(req.params.id), activo));
}
