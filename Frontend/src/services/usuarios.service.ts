import type { Usuario } from '../types/auth.types';
import type {
  ActualizarUsuarioPayload,
  CrearUsuarioPayload,
  RestablecerPasswordPayload,
} from '../types/usuarios.types';
import { api } from './api';

export async function listarUsuarios(): Promise<Usuario[]> {
  const { data } = await api.get<Usuario[]>('/usuarios');
  return data;
}

export async function crearUsuario(datos: CrearUsuarioPayload): Promise<Usuario> {
  const { data } = await api.post<Usuario>('/usuarios', datos);
  return data;
}

export async function actualizarUsuario(id: number, datos: ActualizarUsuarioPayload): Promise<Usuario> {
  const { data } = await api.patch<Usuario>(`/usuarios/${id}`, datos);
  return data;
}

export async function cambiarEstadoUsuario(id: number, activo: boolean): Promise<Usuario> {
  const { data } = await api.patch<Usuario>(`/usuarios/${id}/estado`, { activo });
  return data;
}

export async function restablecerPasswordUsuario(
  id: number,
  datos: RestablecerPasswordPayload,
): Promise<Usuario> {
  const { data } = await api.post<Usuario>(`/usuarios/${id}/restablecer-password`, datos);
  return data;
}
