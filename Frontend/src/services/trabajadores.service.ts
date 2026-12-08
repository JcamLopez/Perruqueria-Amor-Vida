import type { Usuario } from '../types/auth.types';
import type {
  ActualizarTrabajadorPayload,
  CrearTrabajadorPayload,
  Jornada,
  Trabajador,
  TrabajadorDeCitas,
  TrabajadorAgenda,
  VincularTrabajadorPayload,
} from '../types/trabajadores.types';
import { api } from './api';

const TIMEOUT_ARCHIVOS_MS = 120_000;

export async function listarTrabajadores(): Promise<Trabajador[]> {
  const { data } = await api.get<Trabajador[]>('/trabajadores');
  return data;
}

export async function listarUsuariosSinPerfil(): Promise<Usuario[]> {
  const { data } = await api.get<Usuario[]>('/trabajadores/usuarios-disponibles');
  return data;
}

export async function crearTrabajador(datos: CrearTrabajadorPayload): Promise<Trabajador> {
  const { data } = await api.post<Trabajador>('/trabajadores', datos);
  return data;
}

export async function vincularTrabajador(datos: VincularTrabajadorPayload): Promise<Trabajador> {
  const { data } = await api.post<Trabajador>('/trabajadores/vincular', datos);
  return data;
}

export async function actualizarTrabajador(id: number, datos: ActualizarTrabajadorPayload): Promise<Trabajador> {
  const { data } = await api.put<Trabajador>(`/trabajadores/${id}`, datos);
  return data;
}

export async function actualizarHorario(id: number, horarios: Jornada[]): Promise<Trabajador> {
  const { data } = await api.put<Trabajador>(`/trabajadores/${id}/horario`, { horarios });
  return data;
}

export async function cambiarEstadoTrabajador(id: number, activo: boolean): Promise<Trabajador> {
  const { data } = await api.patch<Trabajador>(`/trabajadores/${id}/estado`, { activo });
  return data;
}

export async function restablecerPasswordTrabajador(id: number, password: string): Promise<Trabajador> {
  const { data } = await api.post<Trabajador>(`/trabajadores/${id}/restablecer-password`, { password });
  return data;
}

export async function subirFotoTrabajador(
  id: number,
  archivo: File,
  alProgresar: (porcentaje: number) => void,
): Promise<Trabajador> {
  const formulario = new FormData();
  formulario.append('foto_trabajador', archivo);
  const { data } = await api.post<Trabajador>(`/trabajadores/${id}/foto`, formulario, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: TIMEOUT_ARCHIVOS_MS,
    onUploadProgress: (evento) => {
      if (evento.total) alProgresar(Math.round((evento.loaded / evento.total) * 100));
    },
  });
  return data;
}

export async function eliminarFotoTrabajador(id: number): Promise<Trabajador> {
  const { data } = await api.delete<Trabajador>(`/trabajadores/${id}/foto`);
  return data;
}

export async function listarTrabajadoresDeCitas(senal?: AbortSignal): Promise<TrabajadorDeCitas[]> {
  const { data } = await api.get<TrabajadorDeCitas[]>('/citas/trabajadores', { signal: senal });
  return data;
}

// Públicos (página /agendar).
export async function listarTrabajadoresPublicos(senal?: AbortSignal): Promise<TrabajadorAgenda[]> {
  const { data } = await api.get<TrabajadorAgenda[]>('/publico/trabajadores', { signal: senal });
  return data;
}

// El trabajador en sesión cierra o inicia su propio día de hoy.
export async function cambiarMiDia(cerrado: boolean): Promise<void> {
  await api.patch('/citas/mi-dia', { cerrado });
}
