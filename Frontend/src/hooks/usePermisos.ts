import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { listarPermisos } from '../services/permisos.service';
import type { GrupoPermisos } from '../types/roles.types';

export const CLAVE_PERMISOS = ['permisos'] as const;

// Catálogo de permisos agrupado por el módulo que define el Backend.
export function usePermisosAgrupados() {
  const consulta = useQuery({
    queryKey: CLAVE_PERMISOS,
    queryFn: listarPermisos,
    staleTime: 5 * 60 * 1000,
  });

  const grupos = useMemo<GrupoPermisos[]>(() => {
    const porModulo = new Map<string, GrupoPermisos>();
    for (const permiso of consulta.data ?? []) {
      const grupo = porModulo.get(permiso.modulo) ?? { modulo: permiso.modulo, permisos: [] };
      grupo.permisos.push(permiso);
      porModulo.set(permiso.modulo, grupo);
    }
    return [...porModulo.values()];
  }, [consulta.data]);

  return { ...consulta, grupos };
}
