import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarPropietario,
  cambiarEstadoPropietario,
  crearPropietario,
  listarPropietarios,
  obtenerPropietario,
} from '../services/propietarios.service';
import type { FiltrosPropietarios, PropietarioPayload } from '../types/propietarios.types';
import { CLAVE_MASCOTAS, CLAVE_PROPIETARIOS } from './clavesConsulta';

export function usePropietarios(filtros: FiltrosPropietarios, habilitado = true) {
  return useQuery({
    queryKey: [...CLAVE_PROPIETARIOS, 'lista', filtros],
    queryFn: ({ signal }) => listarPropietarios(filtros, signal),
    placeholderData: keepPreviousData,
    enabled: habilitado,
  });
}

export function usePropietario(id: number) {
  return useQuery({
    queryKey: [...CLAVE_PROPIETARIOS, 'detalle', id],
    queryFn: () => obtenerPropietario(id),
    enabled: Number.isInteger(id) && id > 0,
  });
}

// Editar un propietario cambia también el resumen que muestran sus mascotas.
function useAlCambiarPropietario() {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: CLAVE_PROPIETARIOS }),
      queryClient.invalidateQueries({ queryKey: CLAVE_MASCOTAS }),
    ]);
  };
}

export function useCrearPropietario() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: PropietarioPayload) => crearPropietario(datos),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVE_PROPIETARIOS }),
  });
}

export function useActualizarPropietario() {
  const alCambiar = useAlCambiarPropietario();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: PropietarioPayload }) => actualizarPropietario(id, datos),
    onSuccess: alCambiar,
  });
}

// Desactivar un propietario desactiva en cascada sus mascotas activas: por eso también se
// invalida ['mascotas'] (listados, fichas y el selector de propietario).
export function useCambiarEstadoPropietario() {
  const alCambiar = useAlCambiarPropietario();
  return useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) => cambiarEstadoPropietario(id, activo),
    onSuccess: alCambiar,
  });
}
