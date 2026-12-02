import type { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/index.js';
import type { LoginInput } from '../schemas/auth.schema.js';
import { obtenerPerfilSesion, iniciarSesion } from '../services/auth.service.js';
import {
  NOMBRE_COOKIE_SESION,
  opcionesEstablecerCookieSesion,
  opcionesLimpiarCookieSesion,
} from '../utils/cookie-sesion.js';

export async function login(req: Request, res: Response): Promise<void> {
  const resultado = await iniciarSesion(req.body as LoginInput);

  res.cookie(NOMBRE_COOKIE_SESION, resultado.token, opcionesEstablecerCookieSesion());
  res.status(200).json({ usuario: resultado.usuario, permisos: resultado.permisos });
}

export async function logout(_req: Request, res: Response): Promise<void> {
  res.clearCookie(NOMBRE_COOKIE_SESION, opcionesLimpiarCookieSesion());
  res.status(200).json({ mensaje: 'Sesión cerrada correctamente' });
}

export async function me(req: Request, res: Response): Promise<void> {
  if (!req.usuario) {
    throw new UnauthorizedError();
  }
  const perfil = await obtenerPerfilSesion(req.usuario.id);
  res.status(200).json(perfil);
}
