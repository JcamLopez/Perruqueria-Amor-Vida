import type { Permiso } from '../types/roles.types';
import { api } from './api';

export async function listarPermisos(): Promise<Permiso[]> {
  const { data } = await api.get<Permiso[]>('/permisos');
  return data;
}
