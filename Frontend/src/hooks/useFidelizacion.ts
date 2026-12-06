import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarCampana,
  buscarPropietariosFidelizacion,
  cambiarEstadoCampana,
  crearCampana,
  listarCampanas,
  listarRedenciones,
  obtenerProgreso,
  redimirPremio,
} from '../services/fidelizacion.service';
import type { CampanaPayload, FiltrosCampanas, FiltrosRedenciones } from '../types/fidelizacion.types';
import { CLAVE_FIDELIZACION } from './clavesConsulta';

export function useCampanas(filtros: FiltrosCampanas, habilitado = true) {
  return useQuery({
    queryKey: [...CLAVE_FIDELIZACION, 'campanas', filtros],
    queryFn: ({ signal }) => listarCampanas(filtros, signal),
    placeholderData: keepPreviousData,
    enabled: habilitado,
  });
}

// El progreso depende de las ventas: siempre se pide fresco.
export function useProgreso(propietarioId: number | null, opciones: { pendientes?: boolean; habilitado?: boolean } = {}) {
  const { pendientes = false, habilitado = true } = opciones;
  return useQuery({
    queryKey: [...CLAVE_FIDELIZACION, 'progreso', propietarioId, pendientes],
    queryFn: ({ signal }) => obtenerProgreso(propietarioId ?? 0, pendientes, signal),
    enabled: habilitado && propietarioId !== null,
    staleTime: 0,
  });
}

export function useBusquedaPropietariosFidelizacion(busqueda: string) {
  return useQuery({
    queryKey: [...CLAVE_FIDELIZACION, 'propietarios', busqueda],
    queryFn: ({ signal }) => buscarPropietariosFidelizacion(busqueda || undefined, signal),
    placeholderData: keepPreviousData,
  });
}

export function useRedenciones(filtros: FiltrosRedenciones, habilitado = true) {
  return useQuery({
    queryKey: [...CLAVE_FIDELIZACION, 'redenciones', filtros],
    queryFn: ({ signal }) => listarRedenciones(filtros, signal),
    placeholderData: keepPreviousData,
    enabled: habilitado,
  });
}

// Se invalida también si falla: un rechazo suele indicar que el progreso cambió.
function useInvalidarFidelizacion() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: CLAVE_FIDELIZACION });
}

export function useCrearCampana() {
  const invalidar = useInvalidarFidelizacion();
  return useMutation({ mutationFn: (datos: CampanaPayload) => crearCampana(datos), onSettled: invalidar });
}

export function useActualizarCampana() {
  const invalidar = useInvalidarFidelizacion();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: CampanaPayload }) => actualizarCampana(id, datos),
    onSettled: invalidar,
  });
}

export function useCambiarEstadoCampana() {
  const invalidar = useInvalidarFidelizacion();
  return useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) => cambiarEstadoCampana(id, activo),
    onSettled: invalidar,
  });
}

export function useRedimirPremio() {
  const invalidar = useInvalidarFidelizacion();
  return useMutation({
    mutationFn: (datos: { campanaId: number; propietarioId: number }) => redimirPremio(datos),
    onSettled: invalidar,
  });
}
