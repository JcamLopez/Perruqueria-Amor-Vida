import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarPromocion,
  cambiarEstadoPromocion,
  crearPromocion,
  listarPromociones,
} from '../services/promociones.service';
import type { FiltrosPromociones, PromocionPayload } from '../types/promociones.types';
import { CLAVE_PAQUETES, CLAVE_PRODUCTOS, CLAVE_PROMOCIONES, CLAVE_SERVICIOS } from './clavesConsulta';

export function usePromociones(filtros: FiltrosPromociones) {
  return useQuery({
    queryKey: [...CLAVE_PROMOCIONES, 'lista', filtros],
    queryFn: ({ signal }) => listarPromociones(filtros, signal),
    placeholderData: keepPreviousData,
  });
}

// Se invalida también si falla: un rechazo suele indicar que el ítem elegido cambió de estado.
function useInvalidarPromociones() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [CLAVE_PROMOCIONES, CLAVE_SERVICIOS, CLAVE_PAQUETES, CLAVE_PRODUCTOS].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
}

export function useCrearPromocion() {
  const invalidar = useInvalidarPromociones();
  return useMutation({ mutationFn: (datos: PromocionPayload) => crearPromocion(datos), onSettled: invalidar });
}

export function useActualizarPromocion() {
  const invalidar = useInvalidarPromociones();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: PromocionPayload }) => actualizarPromocion(id, datos),
    onSettled: invalidar,
  });
}

export function useCambiarEstadoPromocion() {
  const invalidar = useInvalidarPromociones();
  return useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) => cambiarEstadoPromocion(id, activo),
    onSettled: invalidar,
  });
}
