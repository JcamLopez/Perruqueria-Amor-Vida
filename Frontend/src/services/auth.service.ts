import type { LoginFormulario } from '../schemas/auth.schema';
import type { SesionRespuesta } from '../types/auth.types';
import { api } from './api';

export async function iniciarSesion(datos: LoginFormulario): Promise<SesionRespuesta> {
  const { data } = await api.post<SesionRespuesta>('/auth/login', datos);
  return data;
}

export async function obtenerSesion(): Promise<SesionRespuesta> {
  const { data } = await api.get<SesionRespuesta>('/auth/me');
  return data;
}

export async function cerrarSesion(): Promise<void> {
  await api.post('/auth/logout');
}
