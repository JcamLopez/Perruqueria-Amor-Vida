import type { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/index.js';
import type { CambiarEstadoInput } from '../schemas/comunes.schema.js';
import type {
  ActualizarTrabajadorInput,
  CrearTrabajadorInput,
  JornadaInput,
  VincularTrabajadorInput,
} from '../schemas/trabajadores.schema.js';
import type { RestablecerPasswordInput } from '../schemas/usuarios.schema.js';
import * as trabajadoresService from '../services/trabajadores.service.js';
import type { UsuarioSesion } from '../types/auth.types.js';

const idDe = (req: Request) => Number(req.params.id);

function actorDe(req: Request): UsuarioSesion {
  if (!req.usuario) {
    throw new UnauthorizedError();
  }
  return req.usuario;
}

export async function listar(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await trabajadoresService.listarTrabajadores());
}

export async function usuariosDisponibles(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await trabajadoresService.listarUsuariosSinPerfil());
}

export async function obtener(req: Request, res: Response): Promise<void> {
  res.status(200).json(await trabajadoresService.obtenerTrabajador(idDe(req)));
}

export async function crear(req: Request, res: Response): Promise<void> {
  res.status(201).json(await trabajadoresService.crearTrabajador(req.body as CrearTrabajadorInput, actorDe(req)));
}

export async function vincular(req: Request, res: Response): Promise<void> {
  res.status(201).json(await trabajadoresService.vincularTrabajador(req.body as VincularTrabajadorInput, actorDe(req)));
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  res
    .status(200)
    .json(await trabajadoresService.actualizarTrabajador(idDe(req), req.body as ActualizarTrabajadorInput, actorDe(req)));
}

export async function actualizarHorario(req: Request, res: Response): Promise<void> {
  const { horarios } = req.body as { horarios: JornadaInput[] };
  res.status(200).json(await trabajadoresService.actualizarHorario(idDe(req), horarios, actorDe(req)));
}

export async function cambiarEstado(req: Request, res: Response): Promise<void> {
  const { activo } = req.body as CambiarEstadoInput;
  res.status(200).json(await trabajadoresService.cambiarEstado(idDe(req), activo, actorDe(req)));
}

export async function restablecerPassword(req: Request, res: Response): Promise<void> {
  const { password } = req.body as RestablecerPasswordInput;
  res.status(200).json(await trabajadoresService.restablecerPassword(idDe(req), password, actorDe(req)));
}

export async function subirFoto(req: Request, res: Response): Promise<void> {
  const resultado = await trabajadoresService.guardarFoto(idDe(req), req.file, actorDe(req));
  res.status(resultado.reemplazada ? 200 : 201).json(resultado.trabajador);
}

export async function eliminarFoto(req: Request, res: Response): Promise<void> {
  res.status(200).json(await trabajadoresService.eliminarFoto(idDe(req), actorDe(req)));
}
