import type { ClavePermiso } from '../config/permisos';
import { useAuth } from './useAuth';

// Indica si el usuario autenticado tiene la clave de permiso indicada.
export function usePermiso(clave: ClavePermiso): boolean {
  return useAuth().tienePermiso(clave);
}
