import type { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/index.js';
import type { CambiarEstadoInput } from '../schemas/comunes.schema.js';
import type {
  ActualizarUsuarioInput,
  CrearUsuarioInput,
  RestablecerPasswordInput,
} from '../schemas/usuarios.schema.js';
import * as usuariosService from '../services/usuarios.service.js';
import type { UsuarioSesion } from '../types/auth.types.js';

// Usuario autenticado que ejecuta la acción (lo adjunta auth.middleware).
function obtenerActor(req: Request): UsuarioSesion {
  if (!req.usuario) {
    throw new UnauthorizedError();
  }
  return req.usuario;
}

export async function listar(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await usuariosService.listarUsuarios());
}

export async function obtener(req: Request, res: Response): Promise<void> {
  res.status(200).json(await usuariosService.obtenerUsuario(Number(req.params.id)));
}

export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json(await usuariosService.crearUsuario(req.body as CrearUsuarioInput, obtenerActor(req)));
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  res
    .status(200)
    .json(
      await usuariosService.actualizarUsuario(
        Number(req.params.id),
        req.body as ActualizarUsuarioInput,
        obtenerActor(req),
      ),
    );
}

export async function cambiarEstado(req: Request, res: Response): Promise<void> {
  const { activo } = req.body as CambiarEstadoInput;
  res
    .status(200)
    .json(await usuariosService.cambiarEstadoUsuario(Number(req.params.id), activo, obtenerActor(req)));
}

export async function restablecerPassword(req: Request, res: Response): Promise<void> {
  const { password } = req.body as RestablecerPasswordInput;
  res
    .status(200)
    .json(await usuariosService.restablecerPassword(Number(req.params.id), password, obtenerActor(req)));
}
