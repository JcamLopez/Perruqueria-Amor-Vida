import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { obtenerAlertasInventario, obtenerResumen } from '../services/dashboard.service';
import type { ParametrosResumen } from '../types/dashboard.types';
import { CLAVE_DASHBOARD } from './clavesConsulta';

// Las métricas dependen de las ventas del momento: siempre se piden frescas al entrar.
export function useResumenDashboard(parametros: ParametrosResumen, habilitado = true) {
  return useQuery({
    queryKey: [...CLAVE_DASHBOARD, 'resumen', parametros],
    queryFn: ({ signal }) => obtenerResumen(parametros, signal),
    placeholderData: keepPreviousData,
    staleTime: 0,
    enabled: habilitado,
  });
}

export function useAlertasInventario() {
  return useQuery({
    queryKey: [...CLAVE_DASHBOARD, 'alertas-inventario'],
    queryFn: ({ signal }) => obtenerAlertasInventario(signal),
    staleTime: 0,
  });
}
