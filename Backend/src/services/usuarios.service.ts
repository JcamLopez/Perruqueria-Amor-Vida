import { prisma } from '../config/prisma.js';
import { ForbiddenError, NotFoundError, ReglaNegocioError, ValidationError } from '../errors/index.js';
import type { ActualizarUsuarioInput, CrearUsuarioInput } from '../schemas/usuarios.schema.js';
import type { UsuarioSesion } from '../types/auth.types.js';
import { hashPassword } from '../utils/hash.js';
import { mapearUsuario, type UsuarioConRol } from './mapeos.js';
import { obtenerClavesPermisosDeRol } from './permisos.service.js';

const incluirRol = { rol: true } as const;

async function obtenerUsuarioEntidad(id: number): Promise<UsuarioConRol> {
  const usuario = await prisma.usuario.findUnique({ where: { id }, include: incluirRol });
  if (!usuario) {
    throw new NotFoundError('El usuario solicitado no existe');
  }
  return usuario;
}

export async function obtenerRolAsignable(rolId: number) {
  const rol = await prisma.rol.findUnique({ where: { id: rolId } });
  if (!rol) {
    throw new ValidationError('Los datos enviados no son válidos', [
      { campo: 'rolId', mensaje: 'El rol seleccionado no existe' },
    ]);
  }
  if (!rol.activo) {
    throw new ValidationError('Los datos enviados no son válidos', [
      { campo: 'rolId', mensaje: 'El rol seleccionado está desactivado' },
    ]);
  }
  return rol;
}

interface RolComparable {
  id: number;
  esSistema: boolean;
}

// Contexto del usuario autenticado: si su rol es de sistema y qué permisos tiene hoy.
async function obtenerContextoActor(actor: UsuarioSesion) {
  const rol = await prisma.rol.findUnique({ where: { id: actor.rolId }, select: { esSistema: true } });
  const claves = new Set(await obtenerClavesPermisosDeRol(actor.rolId));
  return { esSistema: rol?.esSistema ?? false, claves };
}

// Anti-escalada: nadie puede asignar ni gestionar un rol que supere sus propios permisos.
// Un rol de sistema solo lo maneja quien también tiene un rol de sistema.
export async function validarRolNoExcedeActor(
  rol: RolComparable,
  actor: UsuarioSesion,
  accion: 'asignar' | 'gestionar',
): Promise<void> {
  const contexto = await obtenerContextoActor(actor);
  if (contexto.esSistema) {
    return;
  }

  if (rol.esSistema) {
    throw new ForbiddenError(
      accion === 'asignar'
        ? 'No puedes asignar el rol de administrador del sistema'
        : 'No puedes gestionar a un administrador del sistema',
    );
  }

  const clavesRol = await obtenerClavesPermisosDeRol(rol.id);
  const excede = clavesRol.some((clave) => !contexto.claves.has(clave));
  if (excede) {
    throw new ForbiddenError(
      accion === 'asignar'
        ? 'No puedes asignar un rol con permisos que tú no tienes'
        : 'No puedes gestionar a un usuario cuyo rol tiene permisos que tú no tienes',
    );
  }
}

// Impide dejar el sistema sin administradores activos.
// Un administrador activo es un usuario activo cuyo rol tiene es_sistema = true.
export async function validarQuedaAdministrador(
  actual: UsuarioConRol,
  estadoFinal: { activo: boolean; esAdministrador: boolean },
): Promise<void> {
  const eraAdministradorActivo = actual.activo && actual.rol.esSistema;
  const seguiraSiendoAdministradorActivo = estadoFinal.activo && estadoFinal.esAdministrador;

  if (!eraAdministradorActivo || seguiraSiendoAdministradorActivo) {
    return;
  }

  const administradoresActivos = await prisma.usuario.count({
    where: { activo: true, rol: { esSistema: true } },
  });
  if (administradoresActivos <= 1) {
    throw new ReglaNegocioError('Debe existir al menos un administrador activo en el sistema');
  }
}

export async function listarUsuarios() {
  const usuarios = await prisma.usuario.findMany({
    include: incluirRol,
    orderBy: { nombreCompleto: 'asc' },
  });
  return usuarios.map((usuario) => mapearUsuario(usuario));
}

export async function obtenerUsuario(id: number) {
  const usuario = await obtenerUsuarioEntidad(id);
  return mapearUsuario(usuario);
}

export async function crearUsuario(datos: CrearUsuarioInput, actor: UsuarioSesion) {
  const rol = await obtenerRolAsignable(datos.rolId);
  await validarRolNoExcedeActor(rol, actor, 'asignar');

  const usuario = await prisma.usuario.create({
    data: {
      nombreCompleto: datos.nombreCompleto,
      correo: datos.correo,
      passwordHash: await hashPassword(datos.password),
      rolId: datos.rolId,
    },
    include: incluirRol,
  });

  return mapearUsuario(usuario);
}

export async function actualizarUsuario(id: number, datos: ActualizarUsuarioInput, actor: UsuarioSesion) {
  const actual = await obtenerUsuarioEntidad(id);
  await validarRolNoExcedeActor(actual.rol, actor, 'gestionar');

  const rolFinal =
    datos.rolId !== undefined ? await obtenerRolAsignable(datos.rolId) : actual.rol;
  if (datos.rolId !== undefined) {
    await validarRolNoExcedeActor(rolFinal, actor, 'asignar');
  }

  await validarQuedaAdministrador(actual, {
    activo: actual.activo,
    esAdministrador: rolFinal.esSistema,
  });

  const usuario = await prisma.usuario.update({
    where: { id },
    data: {
      ...(datos.nombreCompleto !== undefined ? { nombreCompleto: datos.nombreCompleto } : {}),
      ...(datos.correo !== undefined ? { correo: datos.correo } : {}),
      ...(datos.rolId !== undefined ? { rolId: datos.rolId } : {}),
    },
    include: incluirRol,
  });

  return mapearUsuario(usuario);
}

export async function cambiarEstadoUsuario(id: number, activo: boolean, actor: UsuarioSesion) {
  const actual = await obtenerUsuarioEntidad(id);
  await validarRolNoExcedeActor(actual.rol, actor, 'gestionar');

  await validarQuedaAdministrador(actual, {
    activo,
    esAdministrador: actual.rol.esSistema,
  });

  const usuario = await prisma.usuario.update({
    where: { id },
    data: { activo },
    include: incluirRol,
  });

  return mapearUsuario(usuario);
}

export async function restablecerPassword(id: number, password: string, actor: UsuarioSesion) {
  const actual = await obtenerUsuarioEntidad(id);
  await validarRolNoExcedeActor(actual.rol, actor, 'gestionar');

  const usuario = await prisma.usuario.update({
    where: { id },
    data: { passwordHash: await hashPassword(password) },
    include: incluirRol,
  });

  return mapearUsuario(usuario);
}
