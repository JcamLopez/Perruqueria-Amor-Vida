import { prisma } from '../config/prisma.js';
import { UnauthorizedError } from '../errors/index.js';
import type { LoginInput } from '../schemas/auth.schema.js';
import type { UsuarioSesion } from '../types/auth.types.js';
import { compararPassword } from '../utils/hash.js';
import { firmarToken } from '../utils/jwt.js';
import { mapearUsuario } from './mapeos.js';
import { obtenerClavesPermisosDeRol } from './permisos.service.js';

const MENSAJE_CREDENCIALES = 'Correo o contraseña incorrectos';
const MENSAJE_SESION_INVALIDA = 'Tu sesión ya no es válida. Inicia sesión nuevamente';

export async function iniciarSesion(datos: LoginInput) {
  const usuario = await prisma.usuario.findUnique({
    where: { correo: datos.correo },
    include: { rol: true },
  });

  if (!usuario) {
    throw new UnauthorizedError(MENSAJE_CREDENCIALES);
  }

  const contrasenaValida = await compararPassword(datos.password, usuario.passwordHash);
  if (!contrasenaValida) {
    throw new UnauthorizedError(MENSAJE_CREDENCIALES);
  }

  if (!usuario.activo) {
    throw new UnauthorizedError('Tu cuenta está desactivada. Contacta al administrador');
  }

  if (!usuario.rol.activo) {
    throw new UnauthorizedError('Tu rol está desactivado. Contacta al administrador');
  }

  const permisos = await obtenerClavesPermisosDeRol(usuario.rolId);

  return {
    token: firmarToken(usuario.id),
    usuario: mapearUsuario(usuario),
    permisos,
  };
}

// Valida en MySQL que el usuario y su rol sigan activos en cada petición autenticada.
export async function obtenerSesionActiva(usuarioId: number): Promise<UsuarioSesion> {
  const usuario = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    select: { id: true, rolId: true, activo: true, rol: { select: { activo: true } } },
  });

  if (!usuario || !usuario.activo || !usuario.rol.activo) {
    throw new UnauthorizedError(MENSAJE_SESION_INVALIDA);
  }

  return { id: usuario.id, rolId: usuario.rolId };
}

export async function obtenerPerfilSesion(usuarioId: number) {
  const usuario = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    include: { rol: true },
  });

  if (!usuario) {
    throw new UnauthorizedError(MENSAJE_SESION_INVALIDA);
  }

  const permisos = await obtenerClavesPermisosDeRol(usuario.rolId);

  return { usuario: mapearUsuario(usuario), permisos };
}
