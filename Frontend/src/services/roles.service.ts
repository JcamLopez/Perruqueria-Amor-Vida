import type { Rol, RolPayload } from '../types/roles.types';
import { api } from './api';

export async function listarRoles(): Promise<Rol[]> {
  const { data } = await api.get<Rol[]>('/roles');
  return data;
}

export async function crearRol(datos: RolPayload): Promise<Rol> {
  const { data } = await api.post<Rol>('/roles', datos);
  return data;
}

export async function actualizarRol(id: number, datos: Partial<RolPayload>): Promise<Rol> {
  const { data } = await api.patch<Rol>(`/roles/${id}`, datos);
  return data;
}

export async function cambiarEstadoRol(id: number, activo: boolean): Promise<Rol> {
  const { data } = await api.patch<Rol>(`/roles/${id}/estado`, { activo });
  return data;
}
