import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  buscarProductosVenta,
  buscarPropietariosVenta,
  cotizarVenta,
  listarOrdenesPorCobrar,
  listarVentas,
  obtenerCompras,
  obtenerVenta,
  registrarVenta,
} from '../services/ventas.service';
import type { ContenidoVentaPayload, CrearVentaPayload, FiltrosVentas } from '../types/ventas.types';
import { CLAVE_ORDENES, CLAVE_PRODUCTOS, CLAVE_VENTAS } from './clavesConsulta';

export function useVentas(filtros: FiltrosVentas) {
  return useQuery({
    queryKey: [...CLAVE_VENTAS, 'lista', filtros],
    queryFn: ({ signal }) => listarVentas(filtros, signal),
    placeholderData: keepPreviousData,
  });
}

export function useVenta(id: number) {
  return useQuery({
    queryKey: [...CLAVE_VENTAS, 'detalle', id],
    queryFn: () => obtenerVenta(id),
    enabled: Number.isInteger(id) && id > 0,
  });
}

// Las consultas de la caja siempre se piden frescas: stock, precios y órdenes cambian a menudo.
export function useBusquedaPropietariosVenta(busqueda: string) {
  return useQuery({
    queryKey: [...CLAVE_VENTAS, 'propietarios', busqueda],
    queryFn: ({ signal }) => buscarPropietariosVenta({ busqueda: busqueda || undefined }, signal),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

export function usePropietarioParaVenta(propietarioId: number | null) {
  return useQuery({
    queryKey: [...CLAVE_VENTAS, 'propietario', propietarioId],
    queryFn: async ({ signal }) =>
      (await buscarPropietariosVenta({ propietarioId: propietarioId ?? 0 }, signal))[0] ?? null,
    enabled: propietarioId !== null,
    staleTime: 0,
  });
}

export function useBusquedaProductosVenta(busqueda: string) {
  return useQuery({
    queryKey: [...CLAVE_VENTAS, 'productos', busqueda],
    queryFn: ({ signal }) => buscarProductosVenta(busqueda || undefined, signal),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

export function useOrdenesPorCobrar(propietarioId: number | null) {
  return useQuery({
    queryKey: [...CLAVE_VENTAS, 'ordenes', propietarioId],
    queryFn: ({ signal }) => listarOrdenesPorCobrar({ propietarioId: propietarioId ?? 0 }, signal),
    enabled: propietarioId !== null,
    staleTime: 0,
  });
}

// La orden desde la que se llegó con "Cobrar orden".
export function useOrdenPorCobrar(ordenId: number | null) {
  return useQuery({
    queryKey: [...CLAVE_VENTAS, 'orden', ordenId],
    queryFn: async ({ signal }) => (await listarOrdenesPorCobrar({ ordenId: ordenId ?? 0 }, signal))[0] ?? null,
    enabled: ordenId !== null,
    retry: false,
    // Solo sirve para armar la caja: no se reutiliza una respuesta anterior.
    gcTime: 0,
  });
}

// Vista previa calculada por el servidor; no guarda nada.
export function useCotizacionVenta(datos: ContenidoVentaPayload | null) {
  return useQuery({
    queryKey: [...CLAVE_VENTAS, 'cotizacion', datos],
    queryFn: ({ signal }) => cotizarVenta(datos as ContenidoVentaPayload, signal),
    enabled: datos !== null,
    placeholderData: keepPreviousData,
    staleTime: 0,
    retry: false,
  });
}

export function useComprasPropietario(propietarioId: number, pagina: number) {
  return useQuery({
    queryKey: [...CLAVE_VENTAS, 'compras', propietarioId, pagina],
    queryFn: () => obtenerCompras(propietarioId, pagina),
    placeholderData: keepPreviousData,
  });
}

// Una venta mueve stock y cobra órdenes. Se invalida también si falla: el rechazo indica que algo cambió.
export function useRegistrarVenta() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: CrearVentaPayload) => registrarVenta(datos),
    // No se espera la recarga: la caja no debe quedarse recalculando lo que acaba de cobrar.
    onSettled: () => {
      for (const queryKey of [CLAVE_VENTAS, CLAVE_ORDENES, CLAVE_PRODUCTOS]) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}
