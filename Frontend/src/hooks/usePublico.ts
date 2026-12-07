import { useMutation, useQuery } from '@tanstack/react-query';
import { consultarFidelizacion, obtenerCatalogo } from '../services/publico.service';
import { CLAVE_CATALOGO_PUBLICO } from './clavesConsulta';

export function useCatalogoPublico() {
  return useQuery({
    queryKey: CLAVE_CATALOGO_PUBLICO,
    queryFn: ({ signal }) => obtenerCatalogo(signal),
    staleTime: 0,
  });
}

// Es una acción puntual: el resultado no se guarda en caché.
export function useConsultaFidelizacion() {
  return useMutation({ mutationFn: (documento: string) => consultarFidelizacion(documento), gcTime: 0 });
}
