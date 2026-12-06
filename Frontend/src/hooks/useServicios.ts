import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarServicio,
  cambiarEstadoServicio,
  crearServicio,
  eliminarImagenServicio,
  listarServicios,
  listarServiciosActivos,
  subirImagenServicio,
} from '../services/servicios.service';
import type { FiltrosServicios, ServicioPayload } from '../types/servicios.types';
import { CLAVE_PAQUETES, CLAVE_PROMOCIONES, CLAVE_SERVICIOS } from './clavesConsulta';

export function useServicios(filtros: FiltrosServicios) {
  return useQuery({
    queryKey: [...CLAVE_SERVICIOS, 'lista', filtros],
    queryFn: ({ signal }) => listarServicios(filtros, signal),
    placeholderData: keepPreviousData,
  });
}

// Todos los servicios activos (todas las páginas), para armar paquetes.
export function useServiciosActivos(habilitado: boolean) {
  return useQuery({
    queryKey: [...CLAVE_SERVICIOS, 'activos'],
    queryFn: ({ signal }) => listarServiciosActivos(signal),
    enabled: habilitado,
  });
}

// Paquetes y promociones muestran nombre, precio y estado de los servicios: se refrescan juntos.
function useInvalidarServicios() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: CLAVE_SERVICIOS }),
      queryClient.invalidateQueries({ queryKey: CLAVE_PAQUETES }),
      queryClient.invalidateQueries({ queryKey: CLAVE_PROMOCIONES }),
    ]);
}

export function useCrearServicio() {
  const invalidar = useInvalidarServicios();
  return useMutation({
    mutationFn: (datos: ServicioPayload) => crearServicio(datos),
    onSuccess: invalidar,
  });
}

export function useActualizarServicio() {
  const invalidar = useInvalidarServicios();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: ServicioPayload }) => actualizarServicio(id, datos),
    onSuccess: invalidar,
  });
}

export function useCambiarEstadoServicio() {
  const invalidar = useInvalidarServicios();
  return useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) => cambiarEstadoServicio(id, activo),
    onSuccess: invalidar,
  });
}

// La invalidación se hace también si falla: el servicio pudo haberse guardado antes que la imagen.
export function useSubirImagenServicio() {
  const invalidar = useInvalidarServicios();
  return useMutation({
    mutationFn: ({ id, imagen }: { id: number; imagen: File }) => subirImagenServicio(id, imagen),
    onSettled: invalidar,
  });
}

export function useEliminarImagenServicio() {
  const invalidar = useInvalidarServicios();
  return useMutation({
    mutationFn: (id: number) => eliminarImagenServicio(id),
    onSettled: invalidar,
  });
}
