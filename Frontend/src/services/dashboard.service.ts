import type { AlertasInventario, ParametrosResumen, ResumenDashboard } from '../types/dashboard.types';
import { api } from './api';

export async function obtenerResumen(parametros: ParametrosResumen, senal?: AbortSignal): Promise<ResumenDashboard> {
  const { data } = await api.get<ResumenDashboard>('/dashboard/resumen', { params: parametros, signal: senal });
  return data;
}

export async function obtenerAlertasInventario(senal?: AbortSignal): Promise<AlertasInventario> {
  const { data } = await api.get<AlertasInventario>('/dashboard/alertas-inventario', { signal: senal });
  return data;
}
