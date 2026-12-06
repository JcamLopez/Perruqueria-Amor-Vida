import type { ResultadoPaginado } from '../types/api.types';
import type {
  CatalogoOrden,
  Cotizacion,
  CotizarPayload,
  CrearOrdenPayload,
  EstadoOrden,
  FiltrosOrdenes,
  HistorialOrdenes,
  MascotaParaOrden,
  Orden,
  OrdenPayload,
  OrigenHistorial,
} from '../types/ordenes.types';
import { api } from './api';

export async function listarOrdenes(filtros: FiltrosOrdenes, senal?: AbortSignal): Promise<ResultadoPaginado<Orden>> {
  const { data } = await api.get<ResultadoPaginado<Orden>>('/ordenes', { params: filtros, signal: senal });
  return data;
}

export async function obtenerOrden(id: number): Promise<Orden> {
  const { data } = await api.get<Orden>(`/ordenes/${id}`);
  return data;
}

export async function buscarMascotasParaOrden(
  filtros: { busqueda?: string; mascotaId?: number },
  senal?: AbortSignal,
): Promise<MascotaParaOrden[]> {
  const { data } = await api.get<MascotaParaOrden[]>('/ordenes/mascotas', { params: filtros, signal: senal });
  return data;
}

export async function obtenerCatalogoOrden(fechaAtencion?: string, senal?: AbortSignal): Promise<CatalogoOrden> {
  const { data } = await api.get<CatalogoOrden>('/ordenes/catalogo', { params: { fechaAtencion }, signal: senal });
  return data;
}

export async function cotizarOrden(datos: CotizarPayload, senal?: AbortSignal): Promise<Cotizacion> {
  const { data } = await api.post<Cotizacion>('/ordenes/cotizar', datos, { signal: senal });
  return data;
}

export async function crearOrden(datos: CrearOrdenPayload): Promise<Orden> {
  const { data } = await api.post<Orden>('/ordenes', datos);
  return data;
}

export async function actualizarOrden(id: number, datos: OrdenPayload): Promise<Orden> {
  const { data } = await api.put<Orden>(`/ordenes/${id}`, datos);
  return data;
}

export async function cambiarEstadoOrden(id: number, estado: EstadoOrden): Promise<Orden> {
  const { data } = await api.patch<Orden>(`/ordenes/${id}/estado`, { estado });
  return data;
}

export async function obtenerHistorial(origen: OrigenHistorial, id: number, pagina: number): Promise<HistorialOrdenes> {
  const { data } = await api.get<HistorialOrdenes>(`/${origen}/${id}/historial`, {
    params: { pagina, porPagina: 5 },
  });
  return data;
}
