import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { actualizarRol, cambiarEstadoRol, crearRol, listarRoles } from '../services/roles.service';
import type { RolPayload } from '../types/roles.types';
import { useAuth } from './useAuth';

export const CLAVE_ROLES = ['roles'] as const;

export function useRoles(habilitado = true) {
  return useQuery({ queryKey: CLAVE_ROLES, queryFn: listarRoles, enabled: habilitado });
}

// Invalida roles (y usuarios, que muestran el rol) y refresca la sesión si cambió el rol propio.
function useAlCambiarRol() {
  const queryClient = useQueryClient();
  const { usuario, refrescarSesion } = useAuth();
  return async (rolId: number) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: CLAVE_ROLES }),
      queryClient.invalidateQueries({ queryKey: ['usuarios'] }),
    ]);
    if (usuario?.rol.id === rolId) {
      await refrescarSesion();
    }
  };
}

export function useCrearRol() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: RolPayload) => crearRol(datos),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVE_ROLES }),
  });
}

export function useActualizarRol() {
  const alCambiar = useAlCambiarRol();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: Partial<RolPayload> }) => actualizarRol(id, datos),
    onSuccess: (rol) => alCambiar(rol.id),
  });
}

export function useCambiarEstadoRol() {
  const alCambiar = useAlCambiarRol();
  return useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) => cambiarEstadoRol(id, activo),
    onSuccess: (rol) => alCambiar(rol.id),
  });
}
