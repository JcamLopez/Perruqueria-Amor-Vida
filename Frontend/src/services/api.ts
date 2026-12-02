import axios, { AxiosError, type AxiosResponse } from 'axios';
import { API_BASE_URL } from '../config/env';
import type { DetalleValidacion, RespuestaErrorApi } from '../types/api.types';

// La sesión viaja en una cookie HttpOnly: withCredentials la envía automáticamente.
// Nunca se guarda el token en localStorage ni en memoria del navegador.
export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Rutas cuyo 401 es esperado y no significa "sesión expirada".
const RUTAS_SIN_EXPIRACION = ['/auth/login', '/auth/me', '/auth/logout'];

type ManejadorSesionExpirada = (mensaje: string) => void;
let manejadorSesionExpirada: ManejadorSesionExpirada | null = null;

// AuthContext registra aquí qué hacer cuando el backend invalida la sesión.
export function registrarManejadorSesionExpirada(manejador: ManejadorSesionExpirada | null): void {
  manejadorSesionExpirada = manejador;
}

function esErrorApi(datos: unknown): datos is RespuestaErrorApi {
  return (
    typeof datos === 'object' &&
    datos !== null &&
    'mensaje' in datos &&
    typeof (datos as { mensaje: unknown }).mensaje === 'string'
  );
}

api.interceptors.response.use(
  (respuesta: AxiosResponse) => respuesta,
  (error: unknown) => {
    if (error instanceof AxiosError && error.response?.status === 401) {
      const url = error.config?.url ?? '';
      const esperado = RUTAS_SIN_EXPIRACION.some((ruta) => url.startsWith(ruta));
      if (!esperado && manejadorSesionExpirada) {
        manejadorSesionExpirada(extraerMensajeError(error));
      }
    }
    return Promise.reject(error);
  },
);

export function extraerMensajeError(error: unknown): string {
  if (error instanceof AxiosError) {
    const datos: unknown = error.response?.data;
    if (esErrorApi(datos)) {
      return datos.mensaje;
    }
    if (!error.response) {
      return 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo';
    }
  }
  return 'Ocurrió un error inesperado. Inténtalo de nuevo';
}

export function extraerCodigoError(error: unknown): string | null {
  if (error instanceof AxiosError) {
    const datos: unknown = error.response?.data;
    if (esErrorApi(datos)) {
      return datos.codigo;
    }
  }
  return null;
}

export function extraerDetallesError(error: unknown): DetalleValidacion[] {
  if (error instanceof AxiosError) {
    const datos: unknown = error.response?.data;
    if (esErrorApi(datos) && Array.isArray(datos.detalles)) {
      return datos.detalles;
    }
  }
  return [];
}
