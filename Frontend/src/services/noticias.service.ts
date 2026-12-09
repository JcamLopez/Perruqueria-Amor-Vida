import type {
  Noticia,
  NoticiaPayload,
  NoticiaPublica,
  PaginaNoticiasPublicas,
  Recomendables,
} from '../types/noticias.types';
import { api } from './api';

// Una subida de 5 MB por datos móviles puede tardar más que el timeout general.
const TIMEOUT_ARCHIVOS_MS = 120_000;

export async function listarNoticias(senal?: AbortSignal): Promise<Noticia[]> {
  const { data } = await api.get<Noticia[]>('/noticias', { signal: senal });
  return data;
}

export async function listarRecomendables(senal?: AbortSignal): Promise<Recomendables> {
  const { data } = await api.get<Recomendables>('/noticias/recomendables', { signal: senal });
  return data;
}

export async function crearNoticia(datos: NoticiaPayload): Promise<Noticia> {
  const { data } = await api.post<Noticia>('/noticias', datos);
  return data;
}

export async function actualizarNoticia(id: number, datos: NoticiaPayload): Promise<Noticia> {
  const { data } = await api.put<Noticia>(`/noticias/${id}`, datos);
  return data;
}

export async function cambiarVisibilidadNoticia(id: number, visiblePublico: boolean): Promise<Noticia> {
  const { data } = await api.patch<Noticia>(`/noticias/${id}/estado`, { visiblePublico });
  return data;
}

export async function reordenarNoticias(ids: number[]): Promise<Noticia[]> {
  const { data } = await api.put<Noticia[]>('/noticias/orden', { ids });
  return data;
}

export async function eliminarNoticia(id: number): Promise<void> {
  await api.delete(`/noticias/${id}`);
}

export async function subirPortadaNoticia(
  id: number,
  archivo: File,
  alProgresar?: (porcentaje: number) => void,
): Promise<Noticia> {
  const formulario = new FormData();
  formulario.append('imagen_noticia', archivo);
  const { data } = await api.post<Noticia>(`/noticias/${id}/imagen`, formulario, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: TIMEOUT_ARCHIVOS_MS,
    onUploadProgress: (evento) => {
      if (evento.total) alProgresar?.(Math.round((evento.loaded / evento.total) * 100));
    },
  });
  return data;
}

export async function eliminarPortadaNoticia(id: number): Promise<Noticia> {
  const { data } = await api.delete<Noticia>(`/noticias/${id}/imagen`);
  return data;
}

export async function subirFotoNoticia(id: number, archivo: File): Promise<Noticia> {
  const formulario = new FormData();
  formulario.append('foto_noticia', archivo);
  const { data } = await api.post<Noticia>(`/noticias/${id}/imagenes`, formulario, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: TIMEOUT_ARCHIVOS_MS,
  });
  return data;
}

export async function reordenarFotosNoticia(id: number, ids: number[]): Promise<Noticia> {
  const { data } = await api.put<Noticia>(`/noticias/${id}/imagenes/orden`, { ids });
  return data;
}

export async function eliminarFotoNoticia(id: number, imagenId: number): Promise<Noticia> {
  const { data } = await api.delete<Noticia>(`/noticias/${id}/imagenes/${imagenId}`);
  return data;
}

export async function listarNoticiasPublicas(
  pagina: number,
  porPagina: number,
  senal?: AbortSignal,
): Promise<PaginaNoticiasPublicas> {
  const { data } = await api.get<PaginaNoticiasPublicas>('/publico/noticias', {
    params: { pagina, porPagina },
    signal: senal,
  });
  return data;
}

export async function obtenerNoticiaPublica(slug: string, senal?: AbortSignal): Promise<NoticiaPublica> {
  const { data } = await api.get<NoticiaPublica>(`/publico/noticias/${encodeURIComponent(slug)}`, { signal: senal });
  return data;
}
