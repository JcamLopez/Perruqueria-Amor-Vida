import type { ResultadoPaginado } from '../types/api.types';
import type {
  FiltrosPaquetes,
  Paquete,
  PaquetePayload,
  ResultadoSubidaImagenPaquete,
} from '../types/paquetes.types';
import { api } from './api';

// Una subida por datos móviles puede tardar más que el timeout general.
const TIMEOUT_ARCHIVOS_MS = 120_000;

export async function listarPaquetes(
  filtros: FiltrosPaquetes,
  senal?: AbortSignal,
): Promise<ResultadoPaginado<Paquete>> {
  const { data } = await api.get<ResultadoPaginado<Paquete>>('/paquetes', { params: filtros, signal: senal });
  return data;
}

const TAMANO_PAGINA_COMPLETA = 100; // Máximo que admite la API.

export async function listarPaquetesActivos(senal?: AbortSignal): Promise<Paquete[]> {
  const paquetes: Paquete[] = [];
  for (let pagina = 1; ; pagina += 1) {
    const resultado = await listarPaquetes({ activo: true, pagina, porPagina: TAMANO_PAGINA_COMPLETA }, senal);
    paquetes.push(...resultado.datos);
    if (resultado.datos.length === 0 || paquetes.length >= resultado.total) return paquetes;
  }
}

export async function crearPaquete(datos: PaquetePayload): Promise<Paquete> {
  const { data } = await api.post<Paquete>('/paquetes', datos);
  return data;
}

export async function actualizarPaquete(id: number, datos: PaquetePayload): Promise<Paquete> {
  const { data } = await api.put<Paquete>(`/paquetes/${id}`, datos);
  return data;
}

export async function cambiarEstadoPaquete(id: number, activo: boolean): Promise<Paquete> {
  const { data } = await api.patch<Paquete>(`/paquetes/${id}/estado`, { activo });
  return data;
}

export async function subirImagenPaquete(id: number, imagen: File): Promise<ResultadoSubidaImagenPaquete> {
  const formulario = new FormData();
  formulario.append('imagen', imagen);
  const { data } = await api.post<ResultadoSubidaImagenPaquete>(`/paquetes/${id}/imagen`, formulario, {
    // La instancia usa JSON por defecto; con multipart el navegador agrega el boundary.
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: TIMEOUT_ARCHIVOS_MS,
  });
  return data;
}

export async function eliminarImagenPaquete(id: number): Promise<Paquete> {
  const { data } = await api.delete<Paquete>(`/paquetes/${id}/imagen`);
  return data;
}
