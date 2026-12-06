import type { ResultadoPaginado } from '../types/api.types';
import type {
  Campana,
  CampanaPayload,
  FiltrosCampanas,
  FiltrosRedenciones,
  ProgresoPropietario,
  PropietarioFidelizacion,
  Redencion,
} from '../types/fidelizacion.types';
import { api } from './api';

export async function listarCampanas(filtros: FiltrosCampanas, senal?: AbortSignal): Promise<ResultadoPaginado<Campana>> {
  const { data } = await api.get<ResultadoPaginado<Campana>>('/fidelizacion/campanas', { params: filtros, signal: senal });
  return data;
}

export async function crearCampana(datos: CampanaPayload): Promise<Campana> {
  const { data } = await api.post<Campana>('/fidelizacion/campanas', datos);
  return data;
}

export async function actualizarCampana(id: number, datos: CampanaPayload): Promise<Campana> {
  const { data } = await api.put<Campana>(`/fidelizacion/campanas/${id}`, datos);
  return data;
}

export async function cambiarEstadoCampana(id: number, activo: boolean): Promise<Campana> {
  const { data } = await api.patch<Campana>(`/fidelizacion/campanas/${id}/estado`, { activo });
  return data;
}

export async function obtenerProgreso(
  propietarioId: number,
  pendientes: boolean,
  senal?: AbortSignal,
): Promise<ProgresoPropietario> {
  const { data } = await api.get<ProgresoPropietario>(`/fidelizacion/progreso/${propietarioId}`, {
    params: pendientes ? { pendientes: true } : undefined,
    signal: senal,
  });
  return data;
}

export async function buscarPropietariosFidelizacion(
  busqueda: string | undefined,
  senal?: AbortSignal,
): Promise<PropietarioFidelizacion[]> {
  const { data } = await api.get<PropietarioFidelizacion[]>('/fidelizacion/propietarios', {
    params: { busqueda },
    signal: senal,
  });
  return data;
}

export async function redimirPremio(datos: { campanaId: number; propietarioId: number }): Promise<Redencion> {
  const { data } = await api.post<Redencion>('/fidelizacion/redenciones', datos);
  return data;
}

export async function listarRedenciones(
  filtros: FiltrosRedenciones,
  senal?: AbortSignal,
): Promise<ResultadoPaginado<Redencion>> {
  const { data } = await api.get<ResultadoPaginado<Redencion>>('/fidelizacion/redenciones', {
    params: filtros,
    signal: senal,
  });
  return data;
}
