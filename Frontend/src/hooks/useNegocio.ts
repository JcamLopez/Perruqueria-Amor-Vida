import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { actualizarNegocio, obtenerNegocio } from '../services/negocio.service';
import type { NegocioPayload } from '../types/negocio.types';
import { CLAVE_CATALOGO_PUBLICO, CLAVE_NEGOCIO } from './clavesConsulta';

export function useNegocio() {
  return useQuery({ queryKey: CLAVE_NEGOCIO, queryFn: ({ signal }) => obtenerNegocio(signal) });
}

export function useActualizarNegocio() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: NegocioPayload) => actualizarNegocio(datos),
    onSuccess: (guardado) => {
      queryClient.setQueryData(CLAVE_NEGOCIO, guardado);
      return queryClient.invalidateQueries({ queryKey: CLAVE_CATALOGO_PUBLICO });
    },
  });
}
