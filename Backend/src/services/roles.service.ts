import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { NotFoundError, ReglaNegocioError } from '../errors/index.js';
import type { ActualizarRolInput, CrearRolInput } from '../schemas/roles.schema.js';
import { mapearRol } from './mapeos.js';
import { verificarPermisosExisten } from './permisos.service.js';

const incluirPermisosRol = {
  permisos: { include: { permiso: true } },
} satisfies Prisma.RolInclude;

const MENSAJE_ROL_NO_EXISTE = 'El rol solicitado no existe';

export async function listarRoles() {
  const roles = await prisma.rol.findMany({
    include: incluirPermisosRol,
    orderBy: { nombre: 'asc' },
  });
  return roles.map((rol) => mapearRol(rol));
}

export async function obtenerRol(id: number) {
  const rol = await prisma.rol.findUnique({ where: { id }, include: incluirPermisosRol });
  if (!rol) {
    throw new NotFoundError(MENSAJE_ROL_NO_EXISTE);
  }
  return mapearRol(rol);
}

export async function crearRol(datos: CrearRolInput) {
  await verificarPermisosExisten(datos.permisoIds);

  const rol = await prisma.rol.create({
    data: {
      nombre: datos.nombre,
      descripcion: datos.descripcion ?? null,
      permisos: {
        create: datos.permisoIds.map((permisoId) => ({ permisoId })),
      },
    },
    include: incluirPermisosRol,
  });

  return mapearRol(rol);
}

export async function actualizarRol(id: number, datos: ActualizarRolInput) {
  const actual = await prisma.rol.findUnique({
    where: { id },
    include: { permisos: true },
  });
  if (!actual) {
    throw new NotFoundError(MENSAJE_ROL_NO_EXISTE);
  }

  if (datos.permisoIds !== undefined) {
    await verificarPermisosExisten(datos.permisoIds);

    if (actual.esSistema) {
      const idsNuevos = new Set(datos.permisoIds);
      const quitaAlgunPermiso = actual.permisos.some((relacion) => !idsNuevos.has(relacion.permisoId));
      if (quitaAlgunPermiso) {
        throw new ReglaNegocioError('El rol de sistema debe conservar todos sus permisos');
      }
    }
  }

  const rol = await prisma.rol.update({
    where: { id },
    data: {
      ...(datos.nombre !== undefined ? { nombre: datos.nombre } : {}),
      ...(datos.descripcion !== undefined ? { descripcion: datos.descripcion } : {}),
      ...(datos.permisoIds !== undefined
        ? {
            permisos: {
              deleteMany: {},
              create: datos.permisoIds.map((permisoId) => ({ permisoId })),
            },
          }
        : {}),
    },
    include: incluirPermisosRol,
  });

  return mapearRol(rol);
}

export async function cambiarEstadoRol(id: number, activo: boolean) {
  const rol = await prisma.rol.findUnique({ where: { id } });
  if (!rol) {
    throw new NotFoundError(MENSAJE_ROL_NO_EXISTE);
  }

  if (!activo) {
    if (rol.esSistema) {
      throw new ReglaNegocioError('El rol de sistema no se puede desactivar');
    }

    const usuariosActivos = await prisma.usuario.count({
      where: { rolId: id, activo: true },
    });
    if (usuariosActivos > 0) {
      throw new ReglaNegocioError(
        `No se puede desactivar el rol: tiene ${usuariosActivos} usuario(s) activo(s) asignado(s)`,
      );
    }
  }

  const actualizado = await prisma.rol.update({
    where: { id },
    data: { activo },
    include: incluirPermisosRol,
  });

  return mapearRol(actualizado);
}
