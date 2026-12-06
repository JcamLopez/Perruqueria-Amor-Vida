import type { RequestHandler } from 'express';
import { UnauthorizedError } from '../errors/index.js';
import { obtenerSesionActiva } from '../services/auth.service.js';
import { NOMBRE_COOKIE_SESION } from '../utils/cookie-sesion.js';
import { verificarToken } from '../utils/jwt.js';

// Lee el JWT desde la cookie HttpOnly, verifica su firma y expiración,
// y confirma en MySQL que el usuario y su rol sigan activos.
export const autenticar: RequestHandler = async (req, _res, next) => {
  const token: unknown = req.cookies?.[NOMBRE_COOKIE_SESION];

  if (typeof token !== 'string' || token.length === 0) {
    throw new UnauthorizedError();
  }

  const carga = verificarToken(token);
  if (!carga) {
    throw new UnauthorizedError('Tu sesión no es válida o expiró. Inicia sesión nuevamente');
  }

  req.usuario = await obtenerSesionActiva(carga.usuarioId);
  next();
};
