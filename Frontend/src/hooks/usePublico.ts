import { useMutation, useQuery } from '@tanstack/react-query';
import { consultarFidelizacion, obtenerAdopcionPublica, obtenerCatalogo } from '../services/publico.service';
import { CLAVE_ADOPCION_PUBLICA, CLAVE_CATALOGO_PUBLICO } from './clavesConsulta';

export function useCatalogoPublico() {
  return useQuery({
    queryKey: CLAVE_CATALOGO_PUBLICO,
    queryFn: ({ signal }) => obtenerCatalogo(signal),
    staleTime: 0,
  });
}

export function useAdopcionPublica() {
  return useQuery({
    queryKey: CLAVE_ADOPCION_PUBLICA,
    queryFn: ({ signal }) => obtenerAdopcionPublica(signal),
    staleTime: 60_000,
  });
}

// Es una acción puntual: el resultado no se guarda en caché.
export function useConsultaFidelizacion() {
  return useMutation({ mutationFn: (documento: string) => consultarFidelizacion(documento), gcTime: 0 });
}
