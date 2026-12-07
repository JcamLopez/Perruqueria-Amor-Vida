import type { ResultadoPaginado } from '../types/api.types';
import type { Orden } from '../types/ordenes.types';
import type {
  ComprasPropietario,
  ContenidoVentaPayload,
  CotizacionVenta,
  CrearVentaPayload,
  FiltrosVentas,
  ProductoParaVenta,
  PropietarioParaVenta,
  Venta,
} from '../types/ventas.types';
import { api } from './api';

export async function listarVentas(filtros: FiltrosVentas, senal?: AbortSignal): Promise<ResultadoPaginado<Venta>> {
  const { data } = await api.get<ResultadoPaginado<Venta>>('/ventas', { params: filtros, signal: senal });
  return data;
}

export async function obtenerVenta(id: number): Promise<Venta> {
  const { data } = await api.get<Venta>(`/ventas/${id}`);
  return data;
}

export async function cotizarVenta(datos: ContenidoVentaPayload, senal?: AbortSignal): Promise<CotizacionVenta> {
  const { data } = await api.post<CotizacionVenta>('/ventas/cotizar', datos, { signal: senal });
  return data;
}

export async function registrarVenta(datos: CrearVentaPayload): Promise<Venta> {
  const { data } = await api.post<Venta>('/ventas', datos);
  return data;
}

export async function buscarPropietariosVenta(
  filtros: { busqueda?: string; propietarioId?: number },
  senal?: AbortSignal,
): Promise<PropietarioParaVenta[]> {
  const { data } = await api.get<PropietarioParaVenta[]>('/ventas/propietarios', { params: filtros, signal: senal });
  return data;
}

export async function buscarProductosVenta(busqueda: string | undefined, senal?: AbortSignal): Promise<ProductoParaVenta[]> {
  const { data } = await api.get<ProductoParaVenta[]>('/ventas/productos', { params: { busqueda }, signal: senal });
  return data;
}

export async function listarOrdenesPorCobrar(
  filtros: { propietarioId?: number; ordenId?: number },
  senal?: AbortSignal,
): Promise<Orden[]> {
  const { data } = await api.get<Orden[]>('/ventas/ordenes-pendientes', { params: filtros, signal: senal });
  return data;
}

export async function obtenerCompras(propietarioId: number, pagina: number): Promise<ComprasPropietario> {
  const { data } = await api.get<ComprasPropietario>(`/propietarios/${propietarioId}/compras`, {
    params: { pagina, porPagina: 5 },
  });
  return data;
}
