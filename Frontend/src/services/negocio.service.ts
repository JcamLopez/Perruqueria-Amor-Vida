import type { Negocio, NegocioPayload } from '../types/negocio.types';
import { api } from './api';

export async function obtenerNegocio(senal?: AbortSignal): Promise<Negocio> {
  const { data } = await api.get<Negocio>('/negocio', { signal: senal });
  return data;
}

export async function actualizarNegocio(datos: NegocioPayload): Promise<Negocio> {
  const { data } = await api.put<Negocio>('/negocio', datos);
  return data;
}
