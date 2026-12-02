import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarUsuario,
  cambiarEstadoUsuario,
  crearUsuario,
  listarUsuarios,
  restablecerPasswordUsuario,
} from '../services/usuarios.service';
import type {
  ActualizarUsuarioPayload,
  CrearUsuarioPayload,
  RestablecerPasswordPayload,
} from '../types/usuarios.types';
import { useAuth } from './useAuth';

export const CLAVE_USUARIOS = ['usuarios'] as const;

export function useUsuarios() {
  return useQuery({ queryKey: CLAVE_USUARIOS, queryFn: listarUsuarios });
}

// Invalida el listado y refresca la sesión si el usuario editado es el propio.
function useAlCambiarUsuario() {
  const queryClient = useQueryClient();
  const { usuario, refrescarSesion } = useAuth();
  return async (usuarioId: number) => {
    await queryClient.invalidateQueries({ queryKey: CLAVE_USUARIOS });
    if (usuario?.id === usuarioId) {
      await refrescarSesion();
    }
  };
}

export function useCrearUsuario() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: CrearUsuarioPayload) => crearUsuario(datos),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVE_USUARIOS }),
  });
}

export function useActualizarUsuario() {
  const alCambiar = useAlCambiarUsuario();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: ActualizarUsuarioPayload }) => actualizarUsuario(id, datos),
    onSuccess: (usuario) => alCambiar(usuario.id),
  });
}

export function useCambiarEstadoUsuario() {
  const alCambiar = useAlCambiarUsuario();
  return useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) => cambiarEstadoUsuario(id, activo),
    onSuccess: (usuario) => alCambiar(usuario.id),
  });
}

export function useRestablecerPassword() {
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: RestablecerPasswordPayload }) =>
      restablecerPasswordUsuario(id, datos),
  });
}
