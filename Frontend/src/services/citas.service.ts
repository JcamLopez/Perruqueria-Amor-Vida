import type { ResultadoPaginado } from '../types/api.types';
import type { AccionCita, Cita, CitaCreada, FiltrosCitas, ResumenCitas, SolicitudCitaPayload } from '../types/citas.types';
import { api } from './api';

export async function solicitarCita(datos: SolicitudCitaPayload): Promise<CitaCreada> {
  const { data } = await api.post<CitaCreada>('/publico/citas', datos);
  return data;
}

export async function listarCitas(filtros: FiltrosCitas, senal?: AbortSignal): Promise<ResultadoPaginado<Cita>> {
  const { data } = await api.get<ResultadoPaginado<Cita>>('/citas', { params: filtros, signal: senal });
  return data;
}

export async function obtenerResumenCitas(senal?: AbortSignal): Promise<ResumenCitas> {
  const { data } = await api.get<ResumenCitas>('/citas/resumen', { signal: senal });
  return data;
}

export async function obtenerCita(id: number, senal?: AbortSignal): Promise<Cita> {
  const { data } = await api.get<Cita>(`/citas/${id}`, { signal: senal });
  return data;
}

export async function gestionarCita(id: number, accion: AccionCita): Promise<Cita> {
  const { data } = await api.patch<Cita>(`/citas/${id}`, accion);
  return data;
}
