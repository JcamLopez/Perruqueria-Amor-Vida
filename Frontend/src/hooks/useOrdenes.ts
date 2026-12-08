import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarOrden,
  buscarMascotasParaOrden,
  cambiarEstadoOrden,
  cotizarOrden,
  crearOrden,
  listarOrdenes,
  obtenerCatalogoOrden,
  obtenerHistorial,
  obtenerOrden,
} from '../services/ordenes.service';
import type {
  CotizarPayload,
  CrearOrdenPayload,
  EstadoOrden,
  FiltrosOrdenes,
  OrdenPayload,
  OrigenHistorial,
} from '../types/ordenes.types';
import { CLAVE_CITAS, CLAVE_ORDENES } from './clavesConsulta';

export function useOrdenes(filtros: FiltrosOrdenes) {
  return useQuery({
    queryKey: [...CLAVE_ORDENES, 'lista', filtros],
    queryFn: ({ signal }) => listarOrdenes(filtros, signal),
    placeholderData: keepPreviousData,
  });
}

export function useOrden(id: number, opciones: { refrescarAlMontar?: boolean } = {}) {
  return useQuery({
    refetchOnMount: opciones.refrescarAlMontar ? 'always' : true,
    queryKey: [...CLAVE_ORDENES, 'detalle', id],
    queryFn: () => obtenerOrden(id),
    enabled: Number.isInteger(id) && id > 0,
  });
}

export function useBusquedaMascotasOrden(busqueda: string) {
  return useQuery({
    queryKey: [...CLAVE_ORDENES, 'mascotas', busqueda],
    queryFn: ({ signal }) => buscarMascotasParaOrden({ busqueda: busqueda || undefined }, signal),
    placeholderData: keepPreviousData,
  });
}

// Datos al día de una mascota (alerta y consentimiento) para la orden en curso.
export function useMascotaParaOrden(mascotaId: number | null) {
  return useQuery({
    queryKey: [...CLAVE_ORDENES, 'mascota', mascotaId],
    queryFn: async ({ signal }) => (await buscarMascotasParaOrden({ mascotaId: mascotaId ?? 0 }, signal))[0] ?? null,
    enabled: mascotaId !== null,
  });
}

export function useCatalogoOrden(fechaAtencion: string | undefined) {
  return useQuery({
    queryKey: [...CLAVE_ORDENES, 'catalogo', fechaAtencion ?? 'hoy'],
    queryFn: ({ signal }) => obtenerCatalogoOrden(fechaAtencion, signal),
    placeholderData: keepPreviousData,
    // Precios y promociones pueden cambiar desde otros módulos.
    staleTime: 0,
  });
}

// Vista previa calculada por el servidor; no guarda nada.
export function useCotizacion(datos: CotizarPayload | null) {
  return useQuery({
    queryKey: [...CLAVE_ORDENES, 'cotizacion', datos],
    queryFn: ({ signal }) => cotizarOrden(datos as CotizarPayload, signal),
    enabled: datos !== null,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

export function useHistorialOrdenes(origen: OrigenHistorial, id: number, pagina: number) {
  return useQuery({
    queryKey: [...CLAVE_ORDENES, 'historial', origen, id, pagina],
    queryFn: () => obtenerHistorial(origen, id, pagina),
    placeholderData: keepPreviousData,
  });
}

// Se invalida también si falla: un rechazo suele indicar que algo cambió en el servidor.
function useInvalidarOrdenes() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: CLAVE_ORDENES });
}

export function useCrearOrden() {
  const invalidar = useInvalidarOrdenes();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: CrearOrdenPayload) => crearOrden(datos),
    onSettled: async (_orden, _error, datos) => {
      // La cita de origen pasa a atendida.
      if (datos.citaId !== undefined) await queryClient.invalidateQueries({ queryKey: CLAVE_CITAS });
      return invalidar();
    },
  });
}

export function useActualizarOrden() {
  const invalidar = useInvalidarOrdenes();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: OrdenPayload }) => actualizarOrden(id, datos),
    onSettled: invalidar,
  });
}

export function useCambiarEstadoOrden() {
  const invalidar = useInvalidarOrdenes();
  return useMutation({
    mutationFn: ({ id, estado }: { id: number; estado: EstadoOrden }) => cambiarEstadoOrden(id, estado),
    onSettled: invalidar,
  });
}
