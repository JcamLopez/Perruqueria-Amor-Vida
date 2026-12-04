import type { ResultadoPaginado } from '../types/api.types';
import type {
  FiltrosPropietarios,
  Propietario,
  PropietarioDetalle,
  PropietarioListado,
  PropietarioPayload,
  ResultadoCambioEstadoPropietario,
} from '../types/propietarios.types';
import { api } from './api';

export async function listarPropietarios(
  filtros: FiltrosPropietarios,
  senal?: AbortSignal,
): Promise<ResultadoPaginado<PropietarioListado>> {
  const { data } = await api.get<ResultadoPaginado<PropietarioListado>>('/propietarios', {
    params: filtros,
    signal: senal,
  });
  return data;
}

export async function obtenerPropietario(id: number): Promise<PropietarioDetalle> {
  const { data } = await api.get<PropietarioDetalle>(`/propietarios/${id}`);
  return data;
}

export async function crearPropietario(datos: PropietarioPayload): Promise<Propietario> {
  const { data } = await api.post<Propietario>('/propietarios', datos);
  return data;
}

export async function actualizarPropietario(id: number, datos: PropietarioPayload): Promise<Propietario> {
  const { data } = await api.patch<Propietario>(`/propietarios/${id}`, datos);
  return data;
}

export async function cambiarEstadoPropietario(
  id: number,
  activo: boolean,
): Promise<ResultadoCambioEstadoPropietario> {
  const { data } = await api.patch<ResultadoCambioEstadoPropietario>(`/propietarios/${id}/estado`, { activo });
  return data;
}
