import { prisma } from '../config/prisma.js';
import { ValidationError } from '../errors/index.js';

export async function listarPermisos() {
  return prisma.permiso.findMany({
    orderBy: [{ modulo: 'asc' }, { clave: 'asc' }],
  });
}

// Consulta en tiempo real las claves vigentes del rol (base del RBAC dinámico).
export async function obtenerClavesPermisosDeRol(rolId: number): Promise<string[]> {
  const relaciones = await prisma.rolPermiso.findMany({
    where: { rolId },
    select: { permiso: { select: { clave: true } } },
  });
  return relaciones.map((relacion) => relacion.permiso.clave);
}

export async function verificarPermisosExisten(permisoIds: number[]): Promise<void> {
  const cantidad = await prisma.permiso.count({ where: { id: { in: permisoIds } } });
  if (cantidad !== permisoIds.length) {
    throw new ValidationError('Los datos enviados no son válidos', [
      { campo: 'permisoIds', mensaje: 'Uno o más permisos no existen' },
    ]);
  }
}
