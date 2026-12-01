import { API_BASE_URL } from '../config/env';
import type { RespuestaSalud } from '../types/salud.types';

// Cliente HTTP mínimo para la fase 0A. En la fase 0B se reemplaza por la instancia Axios con interceptores JWT.
export async function obtenerSalud(): Promise<RespuestaSalud> {
  const respuesta = await fetch(`${API_BASE_URL}/health`);

  if (!respuesta.ok) {
    throw new Error(`La API respondió con estado ${respuesta.status}`);
  }

  return (await respuesta.json()) as RespuestaSalud;
}
