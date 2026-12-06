import type { ResultadoPaginado } from '../types/api.types';
import type {
  FiltrosServicios,
  ResultadoSubidaImagenServicio,
  Servicio,
  ServicioPayload,
} from '../types/servicios.types';
import { api } from './api';

// Una subida por datos móviles puede tardar más que el timeout general.
const TIMEOUT_ARCHIVOS_MS = 120_000;

export async function listarServicios(
  filtros: FiltrosServicios,
  senal?: AbortSignal,
): Promise<ResultadoPaginado<Servicio>> {
  const { data } = await api.get<ResultadoPaginado<Servicio>>('/servicios', { params: filtros, signal: senal });
  return data;
}

const TAMANO_PAGINA_COMPLETA = 100; // Máximo que admite la API.

export async function listarServiciosActivos(senal?: AbortSignal): Promise<Servicio[]> {
  const servicios: Servicio[] = [];
  for (let pagina = 1; ; pagina += 1) {
    const resultado = await listarServicios({ activo: true, pagina, porPagina: TAMANO_PAGINA_COMPLETA }, senal);
    servicios.push(...resultado.datos);
    if (resultado.datos.length === 0 || servicios.length >= resultado.total) return servicios;
  }
}

export async function obtenerServicio(id: number): Promise<Servicio> {
  const { data } = await api.get<Servicio>(`/servicios/${id}`);
  return data;
}

export async function crearServicio(datos: ServicioPayload): Promise<Servicio> {
  const { data } = await api.post<Servicio>('/servicios', datos);
  return data;
}

export async function actualizarServicio(id: number, datos: ServicioPayload): Promise<Servicio> {
  const { data } = await api.put<Servicio>(`/servicios/${id}`, datos);
  return data;
}

export async function cambiarEstadoServicio(id: number, activo: boolean): Promise<Servicio> {
  const { data } = await api.patch<Servicio>(`/servicios/${id}/estado`, { activo });
  return data;
}

export async function subirImagenServicio(id: number, imagen: File): Promise<ResultadoSubidaImagenServicio> {
  const formulario = new FormData();
  formulario.append('imagen', imagen);
  const { data } = await api.post<ResultadoSubidaImagenServicio>(`/servicios/${id}/imagen`, formulario, {
    // La instancia usa JSON por defecto; con multipart el navegador agrega el boundary.
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: TIMEOUT_ARCHIVOS_MS,
  });
  return data;
}

export async function eliminarImagenServicio(id: number): Promise<Servicio> {
  const { data } = await api.delete<Servicio>(`/servicios/${id}/imagen`);
  return data;
}
