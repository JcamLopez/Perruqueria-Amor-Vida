import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PERMISOS } from '../config/permisos';
import { gestionarCita, listarCitas, obtenerCita, obtenerResumenCitas, solicitarCita } from '../services/citas.service';
import type { AccionCita, FiltrosCitas, SolicitudCitaPayload } from '../types/citas.types';
import { CLAVE_CITAS } from './clavesConsulta';
import { usePermiso } from './usePermiso';

export function useCitas(filtros: FiltrosCitas) {
  return useQuery({
    queryKey: [...CLAVE_CITAS, 'lista', filtros],
    queryFn: ({ signal }) => listarCitas(filtros, signal),
    placeholderData: keepPreviousData,
  });
}

// Insignia del menú: se refresca cada minuto mientras el panel está abierto.
export function useResumenCitas() {
  const puede = usePermiso(PERMISOS.citasGestionar);
  return useQuery({
    queryKey: [...CLAVE_CITAS, 'resumen'],
    queryFn: ({ signal }) => obtenerResumenCitas(signal),
    enabled: puede,
    refetchInterval: 60_000,
  });
}

export function useCita(id: number | null) {
  return useQuery({
    queryKey: [...CLAVE_CITAS, 'detalle', id],
    queryFn: ({ signal }) => obtenerCita(id ?? 0, signal),
    enabled: id !== null && id > 0,
  });
}

export function useGestionarCita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, accion }: { id: number; accion: AccionCita }) => gestionarCita(id, accion),
    onSettled: () => queryClient.invalidateQueries({ queryKey: CLAVE_CITAS }),
  });
}

// Acción puntual de la página pública: no se guarda en caché.
export function useSolicitarCita() {
  return useMutation({ mutationFn: (datos: SolicitudCitaPayload) => solicitarCita(datos), gcTime: 0 });
}
