import type { AnimalAdopcion, AnimalPayload, CambioEstadoAnimal } from '../types/adopcion.types';
import { api } from './api';

// Una subida de 5 MB por datos móviles puede tardar más que el timeout general.
const TIMEOUT_ARCHIVOS_MS = 120_000;

export async function listarAnimales(senal?: AbortSignal): Promise<AnimalAdopcion[]> {
  const { data } = await api.get<AnimalAdopcion[]>('/adopcion', { signal: senal });
  return data;
}

export async function crearAnimal(datos: AnimalPayload): Promise<AnimalAdopcion> {
  const { data } = await api.post<AnimalAdopcion>('/adopcion', datos);
  return data;
}

export async function actualizarAnimal(id: number, datos: AnimalPayload): Promise<AnimalAdopcion> {
  const { data } = await api.put<AnimalAdopcion>(`/adopcion/${id}`, datos);
  return data;
}

export async function cambiarEstadoAnimal(id: number, cambio: CambioEstadoAnimal): Promise<AnimalAdopcion> {
  const { data } = await api.patch<AnimalAdopcion>(`/adopcion/${id}/estado`, cambio);
  return data;
}

export async function reordenarAnimales(ids: number[]): Promise<AnimalAdopcion[]> {
  const { data } = await api.put<AnimalAdopcion[]>('/adopcion/orden', { ids });
  return data;
}

export async function eliminarAnimal(id: number): Promise<void> {
  await api.delete(`/adopcion/${id}`);
}

export async function subirFotoAnimal(id: number, archivo: File): Promise<AnimalAdopcion> {
  const formulario = new FormData();
  formulario.append('foto_adopcion', archivo);
  const { data } = await api.post<AnimalAdopcion>(`/adopcion/${id}/fotos`, formulario, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: TIMEOUT_ARCHIVOS_MS,
  });
  return data;
}

export async function reordenarFotosAnimal(id: number, ids: number[]): Promise<AnimalAdopcion> {
  const { data } = await api.put<AnimalAdopcion>(`/adopcion/${id}/fotos/orden`, { ids });
  return data;
}

export async function eliminarFotoAnimal(id: number, fotoId: number): Promise<AnimalAdopcion> {
  const { data } = await api.delete<AnimalAdopcion>(`/adopcion/${id}/fotos/${fotoId}`);
  return data;
}
