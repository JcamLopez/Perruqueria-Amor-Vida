import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarServicio,
  cambiarEstadoServicio,
  crearServicio,
  eliminarImagenServicio,
  listarServicios,
  subirImagenServicio,
} from '../services/servicios.service';
import type { FiltrosServicios, ServicioPayload } from '../types/servicios.types';
import { CLAVE_SERVICIOS } from './clavesConsulta';

export function useServicios(filtros: FiltrosServicios) {
  return useQuery({
    queryKey: [...CLAVE_SERVICIOS, 'lista', filtros],
    queryFn: ({ signal }) => listarServicios(filtros, signal),
    placeholderData: keepPreviousData,
  });
}

function useInvalidarServicios() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: CLAVE_SERVICIOS });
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
