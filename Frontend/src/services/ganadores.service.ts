import type { ActualizarGanadorPayload, CrearGanadorPayload, Ganador } from '../types/ganadores.types';
import { api } from './api';

// Una subida de 5 MB por datos móviles puede tardar más que el timeout general.
const TIMEOUT_ARCHIVOS_MS = 120_000;

export async function listarGanadores(senal?: AbortSignal): Promise<Ganador[]> {
  const { data } = await api.get<Ganador[]>('/ganadores', { signal: senal });
  return data;
}

export async function crearGanador(datos: CrearGanadorPayload): Promise<Ganador> {
  const { data } = await api.post<Ganador>('/ganadores', datos);
  return data;
}

export async function actualizarGanador(id: number, datos: ActualizarGanadorPayload): Promise<Ganador> {
  const { data } = await api.put<Ganador>(`/ganadores/${id}`, datos);
  return data;
}

export async function cambiarEstadoGanador(
  id: number,
  estado: { activo?: boolean; visiblePublico?: boolean },
): Promise<Ganador> {
  const { data } = await api.patch<Ganador>(`/ganadores/${id}/estado`, estado);
  return data;
}

export async function reordenarGanadores(ids: number[]): Promise<Ganador[]> {
  const { data } = await api.put<Ganador[]>('/ganadores/orden', { ids });
  return data;
}

export async function eliminarGanador(id: number): Promise<void> {
  await api.delete(`/ganadores/${id}`);
}

export async function subirFotoGanador(
  id: number,
  archivo: File,
  alProgresar: (porcentaje: number) => void,
): Promise<Ganador> {
  const formulario = new FormData();
  formulario.append('imagen_ganador', archivo);
  const { data } = await api.post<Ganador>(`/ganadores/${id}/imagen`, formulario, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: TIMEOUT_ARCHIVOS_MS,
    onUploadProgress: (evento) => {
      if (evento.total) alProgresar(Math.round((evento.loaded / evento.total) * 100));
    },
  });
  return data;
}

export async function eliminarFotoGanador(id: number): Promise<Ganador> {
  const { data } = await api.delete<Ganador>(`/ganadores/${id}/imagen`);
  return data;
}
