import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarPublicacion,
  cambiarEstadoPublicacion,
  crearPublicacion,
  eliminarImagenGaleria,
  eliminarPublicacion,
  listarGaleria,
  reordenarGaleria,
  subirImagenGaleria,
} from '../services/galeria.service';
import type {
  ActualizarPublicacionPayload,
  CampoImagenGaleria,
  CrearPublicacionPayload,
  PublicacionGaleria,
} from '../types/galeria.types';
import { CLAVE_CATALOGO_PUBLICO, CLAVE_GALERIA } from './clavesConsulta';

export function useGaleria() {
  return useQuery({ queryKey: CLAVE_GALERIA, queryFn: ({ signal }) => listarGaleria(signal) });
}

// Cualquier cambio afecta el listado del panel y la vitrina pública.
function useAlCambiar() {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: CLAVE_GALERIA }),
      queryClient.invalidateQueries({ queryKey: CLAVE_CATALOGO_PUBLICO }),
    ]);
  };
}

export function useCrearPublicacion() {
  const alCambiar = useAlCambiar();
  return useMutation({ mutationFn: (datos: CrearPublicacionPayload) => crearPublicacion(datos), onSuccess: alCambiar });
}

export function useActualizarPublicacion() {
  const alCambiar = useAlCambiar();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: ActualizarPublicacionPayload }) => actualizarPublicacion(id, datos),
    onSuccess: alCambiar,
  });
}

export function useCambiarEstadoPublicacion() {
  const alCambiar = useAlCambiar();
  return useMutation({
    mutationFn: ({ id, estado }: { id: number; estado: { activo?: boolean; visiblePublico?: boolean } }) =>
      cambiarEstadoPublicacion(id, estado),
    onSuccess: alCambiar,
  });
}

export function useReordenarGaleria() {
  const queryClient = useQueryClient();
  const alCambiar = useAlCambiar();
  return useMutation({
    mutationFn: (ids: number[]) => reordenarGaleria(ids),
    // Movimiento inmediato en pantalla; si falla, se recarga el orden real.
    onMutate: (ids) => {
      const actual = queryClient.getQueryData<PublicacionGaleria[]>(CLAVE_GALERIA);
      if (actual) {
        const porId = new Map(actual.map((publicacion) => [publicacion.id, publicacion]));
        queryClient.setQueryData(
          CLAVE_GALERIA,
          ids.flatMap((id) => porId.get(id) ?? []),
        );
      }
    },
    onSettled: alCambiar,
  });
}

export function useEliminarPublicacion() {
  const alCambiar = useAlCambiar();
  return useMutation({ mutationFn: (id: number) => eliminarPublicacion(id), onSuccess: alCambiar });
}

export function useSubirImagenGaleria() {
  const alCambiar = useAlCambiar();
  return useMutation({
    mutationFn: ({
      id,
      campo,
      archivo,
      alProgresar,
    }: {
      id: number;
      campo: CampoImagenGaleria;
      archivo: File;
      alProgresar: (porcentaje: number) => void;
    }) => subirImagenGaleria(id, campo, archivo, alProgresar),
    onSuccess: alCambiar,
  });
}

export function useEliminarImagenGaleria() {
  const alCambiar = useAlCambiar();
  return useMutation({
    mutationFn: ({ id, campo }: { id: number; campo: CampoImagenGaleria }) => eliminarImagenGaleria(id, campo),
    onSuccess: alCambiar,
  });
}
