import type { RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/index.js';
import { obtenerClavesPermisosDeRol } from '../services/permisos.service.js';

// Exige que el usuario autenticado tenga TODAS las claves indicadas.
// Los permisos se consultan en MySQL en cada petición, así que una revocación surte efecto de inmediato.
export function requerirPermiso(...clavesRequeridas: string[]): RequestHandler {
  return async (req, _res, next) => {
    if (!req.usuario) {
      throw new UnauthorizedError();
    }

    const permisosVigentes = await obtenerClavesPermisosDeRol(req.usuario.rolId);
    const autorizado = clavesRequeridas.every((clave) => permisosVigentes.includes(clave));

    if (!autorizado) {
      throw new ForbiddenError();
    }

    next();
  };
}

// Exige que el usuario autenticado tenga AL MENOS UNA de las claves indicadas.
export function requerirAlgunPermiso(...clavesAceptadas: string[]): RequestHandler {
  return async (req, _res, next) => {
    if (!req.usuario) {
      throw new UnauthorizedError();
    }

    const permisosVigentes = await obtenerClavesPermisosDeRol(req.usuario.rolId);
    const autorizado = clavesAceptadas.some((clave) => permisosVigentes.includes(clave));

    if (!autorizado) {
      throw new ForbiddenError();
    }

    next();
  };
}
