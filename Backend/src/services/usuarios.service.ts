import { prisma } from '../config/prisma.js';
import { NotFoundError, ReglaNegocioError, ValidationError } from '../errors/index.js';
import type { ActualizarUsuarioInput, CrearUsuarioInput } from '../schemas/usuarios.schema.js';
import { hashPassword } from '../utils/hash.js';
import { mapearUsuario, type UsuarioConRol } from './mapeos.js';

const incluirRol = { rol: true } as const;

async function obtenerUsuarioEntidad(id: number): Promise<UsuarioConRol> {
  const usuario = await prisma.usuario.findUnique({ where: { id }, include: incluirRol });
  if (!usuario) {
    throw new NotFoundError('El usuario solicitado no existe');
  }
  return usuario;
}

async function obtenerRolAsignable(rolId: number) {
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

// Impide dejar el sistema sin administradores activos.
// Un administrador activo es un usuario activo cuyo rol tiene es_sistema = true.
async function validarQuedaAdministrador(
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

export async function crearUsuario(datos: CrearUsuarioInput) {
  await obtenerRolAsignable(datos.rolId);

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

export async function actualizarUsuario(id: number, datos: ActualizarUsuarioInput) {
  const actual = await obtenerUsuarioEntidad(id);

  const rolFinal =
    datos.rolId !== undefined ? await obtenerRolAsignable(datos.rolId) : actual.rol;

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

export async function cambiarEstadoUsuario(id: number, activo: boolean) {
  const actual = await obtenerUsuarioEntidad(id);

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

export async function restablecerPassword(id: number, password: string) {
  await obtenerUsuarioEntidad(id);

  const usuario = await prisma.usuario.update({
    where: { id },
    data: { passwordHash: await hashPassword(password) },
    include: incluirRol,
  });

  return mapearUsuario(usuario);
}
