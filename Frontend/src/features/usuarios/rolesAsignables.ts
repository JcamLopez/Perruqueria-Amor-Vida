import type { OpcionSelect } from '../../components/ui/Select';
import type { RolResumen } from '../../types/auth.types';
import type { Rol } from '../../types/roles.types';

export interface ActorAsignacion {
  esSistema: boolean;
  tienePermiso: (clave: string) => boolean;
}

// Refleja la regla anti-escalada del Backend (que sigue siendo quien decide):
// un rol de sistema solo lo asigna quien tiene rol de sistema, y nadie asigna permisos que no posee.
export function puedeAsignarRol(rol: Rol, actor: ActorAsignacion): boolean {
  if (actor.esSistema) return true;
  if (rol.esSistema) return false;
  return rol.permisos.every((permiso) => actor.tienePermiso(permiso.clave));
}

// Opciones del selector: roles activos que el actor puede asignar. Al editar, el rol actual
// del usuario se conserva visible (aunque no sea asignable) para no mostrar un valor vacío.
export function construirOpcionesRol(
  roles: Rol[],
  actor: ActorAsignacion,
  rolActual?: RolResumen,
): OpcionSelect[] {
  const opciones: OpcionSelect[] = roles
    .filter((rol) => rol.activo && puedeAsignarRol(rol, actor))
    .map((rol) => ({ valor: rol.id, etiqueta: rol.nombre }));

  if (rolActual && !opciones.some((opcion) => opcion.valor === rolActual.id)) {
    const sufijo = rolActual.activo ? 'rol actual' : 'rol actual, inactivo';
    opciones.unshift({ valor: rolActual.id, etiqueta: `${rolActual.nombre} (${sufijo})` });
  }

  return opciones;
}
