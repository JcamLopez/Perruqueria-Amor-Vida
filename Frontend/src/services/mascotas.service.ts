import { AxiosError } from 'axios';
import type { ResultadoPaginado } from '../types/api.types';
import type {
  FiltrosMascotas,
  Mascota,
  MascotaPayload,
  ResultadoSubidaConsentimiento,
} from '../types/mascotas.types';
import { nombreDesdeContentDisposition } from '../utils/archivos';
import { api } from './api';

// Una subida de 5 MB por datos móviles puede tardar más que el timeout general.
const TIMEOUT_ARCHIVOS_MS = 120_000;

export async function listarMascotas(filtros: FiltrosMascotas): Promise<ResultadoPaginado<Mascota>> {
  const { data } = await api.get<ResultadoPaginado<Mascota>>('/mascotas', { params: filtros });
  return data;
}

export async function obtenerMascota(id: number): Promise<Mascota> {
  const { data } = await api.get<Mascota>(`/mascotas/${id}`);
  return data;
}

export async function crearMascota(datos: MascotaPayload): Promise<Mascota> {
  const { data } = await api.post<Mascota>('/mascotas', datos);
  return data;
}

export async function actualizarMascota(id: number, datos: MascotaPayload): Promise<Mascota> {
  const { data } = await api.patch<Mascota>(`/mascotas/${id}`, datos);
  return data;
}

export async function cambiarEstadoMascota(id: number, activo: boolean): Promise<Mascota> {
  const { data } = await api.patch<Mascota>(`/mascotas/${id}/estado`, { activo });
  return data;
}

export async function subirConsentimiento(
  id: number,
  archivo: File,
  alProgresar: (porcentaje: number) => void,
): Promise<ResultadoSubidaConsentimiento> {
  const formulario = new FormData();
  formulario.append('archivo', archivo);
  const { data } = await api.post<ResultadoSubidaConsentimiento>(`/mascotas/${id}/consentimiento`, formulario, {
    // La instancia usa JSON por defecto; con multipart el navegador agrega el boundary.
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: TIMEOUT_ARCHIVOS_MS,
    onUploadProgress: (evento) => {
      if (evento.total) {
        alProgresar(Math.round((evento.loaded / evento.total) * 100));
      }
    },
  });
  return data;
}

export interface ArchivoDescargado {
  blob: Blob;
  nombre: string | null;
}

// Con responseType 'blob' los errores también llegan como blob: se convierten a JSON
// para que extraerMensajeError muestre el mensaje del Backend.
export async function normalizarErrorBlob(error: unknown): Promise<never> {
  if (error instanceof AxiosError && error.response?.data instanceof Blob) {
    const texto = await error.response.data.text();
    try {
      error.response.data = JSON.parse(texto) as unknown;
    } catch {
      // Cuerpo no JSON: se deja como está y se usa el mensaje genérico.
    }
  }
  throw error;
}

// Pide el archivo autenticado como blob (pasa por el interceptor de sesión de la API).
export async function obtenerArchivoConsentimiento(id: number, descargar: boolean): Promise<ArchivoDescargado> {
  const respuesta = await api
    .get<Blob>(`/mascotas/${id}/consentimiento`, {
      params: descargar ? { descargar: true } : undefined,
      responseType: 'blob',
      timeout: TIMEOUT_ARCHIVOS_MS,
    })
    .catch(normalizarErrorBlob);
  return {
    blob: respuesta.data,
    nombre: nombreDesdeContentDisposition(respuesta.headers['content-disposition']),
  };
}
