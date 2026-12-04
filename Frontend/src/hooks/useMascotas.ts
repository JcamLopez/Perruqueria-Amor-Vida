import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarMascota,
  cambiarEstadoMascota,
  crearMascota,
  listarMascotas,
  obtenerMascota,
  subirConsentimiento,
} from '../services/mascotas.service';
import type { FiltrosMascotas, MascotaPayload } from '../types/mascotas.types';
import { CLAVE_MASCOTAS, CLAVE_PROPIETARIOS } from './clavesConsulta';


export function useMascotas(filtros: FiltrosMascotas) {
  return useQuery({
    queryKey: [...CLAVE_MASCOTAS, 'lista', filtros],
    queryFn: () => listarMascotas(filtros),
    placeholderData: keepPreviousData,
  });
}

export function useMascota(id: number) {
  return useQuery({
    queryKey: [...CLAVE_MASCOTAS, 'detalle', id],
    queryFn: () => obtenerMascota(id),
    enabled: Number.isInteger(id) && id > 0,
  });
}

// Las mascotas cambian el conteo y la lista que muestra cada propietario.
function useAlCambiarMascota() {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: CLAVE_MASCOTAS }),
      queryClient.invalidateQueries({ queryKey: CLAVE_PROPIETARIOS }),
    ]);
  };
}

export function useCrearMascota() {
  const alCambiar = useAlCambiarMascota();
  return useMutation({
    mutationFn: (datos: MascotaPayload) => crearMascota(datos),
    onSuccess: alCambiar,
  });
}

export function useActualizarMascota() {
  const alCambiar = useAlCambiarMascota();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: MascotaPayload }) => actualizarMascota(id, datos),
    onSuccess: alCambiar,
  });
}

export function useCambiarEstadoMascota() {
  const alCambiar = useAlCambiarMascota();
  return useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) => cambiarEstadoMascota(id, activo),
    onSuccess: alCambiar,
  });
}

export function useSubirConsentimiento() {
  const alCambiar = useAlCambiarMascota();
  return useMutation({
    mutationFn: ({ id, archivo, alProgresar }: { id: number; archivo: File; alProgresar: (porcentaje: number) => void }) =>
      subirConsentimiento(id, archivo, alProgresar),
    onSuccess: alCambiar,
  });
}
