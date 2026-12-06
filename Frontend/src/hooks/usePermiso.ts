import type { ClavePermiso } from '../config/permisos';
import { useAuth } from './useAuth';

// Indica si el usuario autenticado tiene la clave de permiso indicada.
export function usePermiso(clave: ClavePermiso): boolean {
  return useAuth().tienePermiso(clave);
}

// Indica si tiene al menos una de las claves.
export function useAlgunPermiso(claves: ClavePermiso[]): boolean {
  const { tienePermiso } = useAuth();
  return claves.some((clave) => tienePermiso(clave));
}
