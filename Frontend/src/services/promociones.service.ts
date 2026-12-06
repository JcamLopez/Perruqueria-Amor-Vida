import type { ResultadoPaginado } from '../types/api.types';
import type { FiltrosPromociones, Promocion, PromocionPayload } from '../types/promociones.types';
import { api } from './api';

export async function listarPromociones(
  filtros: FiltrosPromociones,
  senal?: AbortSignal,
): Promise<ResultadoPaginado<Promocion>> {
  const { data } = await api.get<ResultadoPaginado<Promocion>>('/promociones', { params: filtros, signal: senal });
  return data;
}

export async function crearPromocion(datos: PromocionPayload): Promise<Promocion> {
  const { data } = await api.post<Promocion>('/promociones', datos);
  return data;
}

export async function actualizarPromocion(id: number, datos: PromocionPayload): Promise<Promocion> {
  const { data } = await api.put<Promocion>(`/promociones/${id}`, datos);
  return data;
}

export async function cambiarEstadoPromocion(id: number, activo: boolean): Promise<Promocion> {
  const { data } = await api.patch<Promocion>(`/promociones/${id}/estado`, { activo });
  return data;
}
