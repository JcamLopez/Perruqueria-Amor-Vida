import type {
  ActualizarPublicacionPayload,
  CampoImagenGaleria,
  CrearPublicacionPayload,
  PublicacionGaleria,
} from '../types/galeria.types';
import { api } from './api';

// Una subida de 5 MB por datos móviles puede tardar más que el timeout general.
const TIMEOUT_ARCHIVOS_MS = 120_000;

export async function listarGaleria(senal?: AbortSignal): Promise<PublicacionGaleria[]> {
  const { data } = await api.get<PublicacionGaleria[]>('/galeria', { signal: senal });
  return data;
}

export async function crearPublicacion(datos: CrearPublicacionPayload): Promise<PublicacionGaleria> {
  const { data } = await api.post<PublicacionGaleria>('/galeria', datos);
  return data;
}

export async function actualizarPublicacion(id: number, datos: ActualizarPublicacionPayload): Promise<PublicacionGaleria> {
  const { data } = await api.put<PublicacionGaleria>(`/galeria/${id}`, datos);
  return data;
}

export async function cambiarEstadoPublicacion(
  id: number,
  estado: { activo?: boolean; visiblePublico?: boolean },
): Promise<PublicacionGaleria> {
  const { data } = await api.patch<PublicacionGaleria>(`/galeria/${id}/estado`, estado);
  return data;
}

export async function reordenarGaleria(ids: number[]): Promise<PublicacionGaleria[]> {
  const { data } = await api.put<PublicacionGaleria[]>('/galeria/orden', { ids });
  return data;
}

export async function eliminarPublicacion(id: number): Promise<void> {
  await api.delete(`/galeria/${id}`);
}

export async function subirImagenGaleria(
  id: number,
  campo: CampoImagenGaleria,
  archivo: File,
  alProgresar: (porcentaje: number) => void,
): Promise<PublicacionGaleria> {
  const formulario = new FormData();
  formulario.append('imagen_galeria', archivo);
  const { data } = await api.post<PublicacionGaleria>(`/galeria/${id}/imagen/${campo}`, formulario, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: TIMEOUT_ARCHIVOS_MS,
    onUploadProgress: (evento) => {
      if (evento.total) alProgresar(Math.round((evento.loaded / evento.total) * 100));
    },
  });
  return data;
}

export async function eliminarImagenGaleria(id: number, campo: CampoImagenGaleria): Promise<PublicacionGaleria> {
  const { data } = await api.delete<PublicacionGaleria>(`/galeria/${id}/imagen/${campo}`);
  return data;
}
