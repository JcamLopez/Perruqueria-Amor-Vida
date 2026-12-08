import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarGanador,
  cambiarEstadoGanador,
  crearGanador,
  eliminarFotoGanador,
  eliminarGanador,
  listarGanadores,
  reordenarGanadores,
  subirFotoGanador,
} from '../services/ganadores.service';
import type { ActualizarGanadorPayload, CrearGanadorPayload, Ganador } from '../types/ganadores.types';
import { CLAVE_CATALOGO_PUBLICO, CLAVE_GANADORES } from './clavesConsulta';

export function useGanadores() {
  return useQuery({ queryKey: CLAVE_GANADORES, queryFn: ({ signal }) => listarGanadores(signal) });
}

// Cualquier cambio afecta el listado del panel y el muro público.
function useAlCambiar() {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: CLAVE_GANADORES }),
      queryClient.invalidateQueries({ queryKey: CLAVE_CATALOGO_PUBLICO }),
    ]);
  };
}

export function useCrearGanador() {
  const alCambiar = useAlCambiar();
  return useMutation({ mutationFn: (datos: CrearGanadorPayload) => crearGanador(datos), onSuccess: alCambiar });
}

export function useActualizarGanador() {
  const alCambiar = useAlCambiar();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: ActualizarGanadorPayload }) => actualizarGanador(id, datos),
    onSuccess: alCambiar,
  });
}

export function useCambiarEstadoGanador() {
  const alCambiar = useAlCambiar();
  return useMutation({
    mutationFn: ({ id, estado }: { id: number; estado: { activo?: boolean; visiblePublico?: boolean } }) =>
      cambiarEstadoGanador(id, estado),
    onSuccess: alCambiar,
  });
}

export function useReordenarGanadores() {
  const queryClient = useQueryClient();
  const alCambiar = useAlCambiar();
  return useMutation({
    mutationFn: (ids: number[]) => reordenarGanadores(ids),
    // Movimiento inmediato en pantalla; si falla, se recarga el orden real.
    onMutate: (ids) => {
      const actual = queryClient.getQueryData<Ganador[]>(CLAVE_GANADORES);
      if (actual) {
        const porId = new Map(actual.map((ganador) => [ganador.id, ganador]));
        queryClient.setQueryData(
          CLAVE_GANADORES,
          ids.flatMap((id) => porId.get(id) ?? []),
        );
      }
    },
    onSettled: alCambiar,
  });
}

export function useEliminarGanador() {
  const alCambiar = useAlCambiar();
  return useMutation({ mutationFn: (id: number) => eliminarGanador(id), onSuccess: alCambiar });
}

export function useSubirFotoGanador() {
  const alCambiar = useAlCambiar();
  return useMutation({
    mutationFn: ({ id, archivo, alProgresar }: { id: number; archivo: File; alProgresar: (porcentaje: number) => void }) =>
      subirFotoGanador(id, archivo, alProgresar),
    onSuccess: alCambiar,
  });
}

export function useEliminarFotoGanador() {
  const alCambiar = useAlCambiar();
  return useMutation({ mutationFn: (id: number) => eliminarFotoGanador(id), onSuccess: alCambiar });
}
