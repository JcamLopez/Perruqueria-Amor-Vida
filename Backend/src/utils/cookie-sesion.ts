import type { CookieOptions } from 'express';
import { env } from '../config/env.js';
import { duracionEnSegundos } from './duracion.js';

export const NOMBRE_COOKIE_SESION = 'sesion_amor_vida';

// Opciones comunes para establecer y limpiar la cookie (sin maxAge, que solo aplica al establecerla).
const opcionesBase: CookieOptions = {
  httpOnly: true,
  sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
  secure: env.NODE_ENV === 'production',
  path: '/',
};

export function opcionesEstablecerCookieSesion(): CookieOptions {
  return {
    ...opcionesBase,
    maxAge: duracionEnSegundos(env.JWT_EXPIRES_IN) * 1000,
  };
}

export function opcionesLimpiarCookieSesion(): CookieOptions {
  return { ...opcionesBase };
}
