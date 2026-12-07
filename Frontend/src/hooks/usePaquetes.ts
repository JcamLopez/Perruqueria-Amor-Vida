import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarPaquete,
  cambiarEstadoPaquete,
  crearPaquete,
  eliminarImagenPaquete,
  listarPaquetes,
  listarPaquetesActivos,
  subirImagenPaquete,
} from '../services/paquetes.service';
import type { FiltrosPaquetes, PaquetePayload } from '../types/paquetes.types';
import { CLAVE_PAQUETES, CLAVE_PROMOCIONES, CLAVE_SERVICIOS } from './clavesConsulta';

export function usePaquetes(filtros: FiltrosPaquetes) {
  return useQuery({
    queryKey: [...CLAVE_PAQUETES, 'lista', filtros],
    queryFn: ({ signal }) => listarPaquetes(filtros, signal),
    placeholderData: keepPreviousData,
  });
}

// Todos los paquetes activos (todas las páginas), para elegirlos en una promoción.
export function usePaquetesActivos(habilitado: boolean) {
  return useQuery({
    queryKey: [...CLAVE_PAQUETES, 'activos'],
    queryFn: ({ signal }) => listarPaquetesActivos(signal),
    enabled: habilitado,
  });
}

// Se invalida también si falla: un rechazo suele indicar que un servicio cambió de estado,
// y el paquete pudo haberse guardado antes que su imagen.
function useInvalidarPaquetes() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: CLAVE_PAQUETES }),
      queryClient.invalidateQueries({ queryKey: CLAVE_SERVICIOS }),
      queryClient.invalidateQueries({ queryKey: CLAVE_PROMOCIONES }),
    ]);
}

export function useCrearPaquete() {
  const invalidar = useInvalidarPaquetes();
  return useMutation({ mutationFn: (datos: PaquetePayload) => crearPaquete(datos), onSettled: invalidar });
}

export function useActualizarPaquete() {
  const invalidar = useInvalidarPaquetes();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: PaquetePayload }) => actualizarPaquete(id, datos),
    onSettled: invalidar,
  });
}

export function useCambiarEstadoPaquete() {
  const invalidar = useInvalidarPaquetes();
  return useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) => cambiarEstadoPaquete(id, activo),
    onSettled: invalidar,
  });
}

export function useSubirImagenPaquete() {
  const invalidar = useInvalidarPaquetes();
  return useMutation({
    mutationFn: ({ id, imagen }: { id: number; imagen: File }) => subirImagenPaquete(id, imagen),
    onSettled: invalidar,
  });
}

export function useEliminarImagenPaquete() {
  const invalidar = useInvalidarPaquetes();
  return useMutation({ mutationFn: (id: number) => eliminarImagenPaquete(id), onSettled: invalidar });
}
