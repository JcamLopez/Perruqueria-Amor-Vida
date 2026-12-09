import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarAnimal,
  cambiarEstadoAnimal,
  crearAnimal,
  eliminarAnimal,
  eliminarFotoAnimal,
  listarAnimales,
  reordenarAnimales,
  reordenarFotosAnimal,
  subirFotoAnimal,
} from '../services/adopcion.service';
import type { AnimalPayload, CambioEstadoAnimal } from '../types/adopcion.types';
import { CLAVE_ADOPCION, CLAVE_CATALOGO_PUBLICO } from './clavesConsulta';

export function useAnimales() {
  return useQuery({ queryKey: CLAVE_ADOPCION, queryFn: ({ signal }) => listarAnimales(signal) });
}

// Cualquier cambio afecta el listado del panel y la vitrina pública.
function useMutacionAdopcion<Variables, Resultado>(mutationFn: (variables: Variables) => Promise<Resultado>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: CLAVE_ADOPCION }),
        queryClient.invalidateQueries({ queryKey: CLAVE_CATALOGO_PUBLICO }),
      ]),
  });
}

export const useCrearAnimal = () => useMutacionAdopcion((datos: AnimalPayload) => crearAnimal(datos));
export const useActualizarAnimal = () =>
  useMutacionAdopcion(({ id, datos }: { id: number; datos: AnimalPayload }) => actualizarAnimal(id, datos));
export const useCambiarEstadoAnimal = () =>
  useMutacionAdopcion(({ id, cambio }: { id: number; cambio: CambioEstadoAnimal }) => cambiarEstadoAnimal(id, cambio));
export const useReordenarAnimales = () => useMutacionAdopcion((ids: number[]) => reordenarAnimales(ids));
export const useEliminarAnimal = () => useMutacionAdopcion((id: number) => eliminarAnimal(id));
export const useSubirFotoAnimal = () =>
  useMutacionAdopcion(({ id, archivo }: { id: number; archivo: File }) => subirFotoAnimal(id, archivo));
export const useReordenarFotosAnimal = () =>
  useMutacionAdopcion(({ id, ids }: { id: number; ids: number[] }) => reordenarFotosAnimal(id, ids));
export const useEliminarFotoAnimal = () =>
  useMutacionAdopcion(({ id, fotoId }: { id: number; fotoId: number }) => eliminarFotoAnimal(id, fotoId));
