import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as servicio from '../services/noticias.service';
import type { NoticiaPayload } from '../types/noticias.types';
import { CLAVE_CATALOGO_PUBLICO, CLAVE_NOTICIAS } from './clavesConsulta';

export function useNoticias() {
  return useQuery({ queryKey: CLAVE_NOTICIAS, queryFn: ({ signal }) => servicio.listarNoticias(signal) });
}

export function useRecomendables() {
  return useQuery({
    queryKey: [...CLAVE_NOTICIAS, 'recomendables'],
    queryFn: ({ signal }) => servicio.listarRecomendables(signal),
    staleTime: 0,
  });
}

// Las consultas públicas cuelgan de la clave del catálogo: lo que lo invalida las refresca.
export function useNoticiasPublicas(pagina: number, porPagina: number) {
  return useQuery({
    queryKey: [...CLAVE_CATALOGO_PUBLICO, 'noticias', pagina, porPagina],
    queryFn: ({ signal }) => servicio.listarNoticiasPublicas(pagina, porPagina, signal),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

export function useNoticiaPublica(slug: string) {
  return useQuery({
    queryKey: [...CLAVE_CATALOGO_PUBLICO, 'noticia', slug],
    queryFn: ({ signal }) => servicio.obtenerNoticiaPublica(slug, signal),
    staleTime: 60_000,
    // Un 404 no mejora reintentando y cada intento cuenta para el límite.
    retry: false,
  });
}

// Cualquier cambio afecta el panel y las vistas públicas.
function useMutacionNoticias<Variables, Resultado>(mutationFn: (variables: Variables) => Promise<Resultado>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: CLAVE_NOTICIAS }),
        queryClient.invalidateQueries({ queryKey: CLAVE_CATALOGO_PUBLICO }),
      ]),
  });
}

export const useCrearNoticia = () => useMutacionNoticias((datos: NoticiaPayload) => servicio.crearNoticia(datos));
export const useActualizarNoticia = () =>
  useMutacionNoticias(({ id, datos }: { id: number; datos: NoticiaPayload }) => servicio.actualizarNoticia(id, datos));
export const useVisibilidadNoticia = () =>
  useMutacionNoticias(({ id, visible }: { id: number; visible: boolean }) =>
    servicio.cambiarVisibilidadNoticia(id, visible),
  );
export const useReordenarNoticias = () => useMutacionNoticias((ids: number[]) => servicio.reordenarNoticias(ids));
export const useEliminarNoticia = () => useMutacionNoticias((id: number) => servicio.eliminarNoticia(id));
export const useSubirPortada = () =>
  useMutacionNoticias(
    ({ id, archivo, alProgresar }: { id: number; archivo: File; alProgresar?: (porcentaje: number) => void }) =>
      servicio.subirPortadaNoticia(id, archivo, alProgresar),
  );
export const useEliminarPortada = () => useMutacionNoticias((id: number) => servicio.eliminarPortadaNoticia(id));
export const useSubirFotoNoticia = () =>
  useMutacionNoticias(({ id, archivo }: { id: number; archivo: File }) => servicio.subirFotoNoticia(id, archivo));
export const useReordenarFotosNoticia = () =>
  useMutacionNoticias(({ id, ids }: { id: number; ids: number[] }) => servicio.reordenarFotosNoticia(id, ids));
export const useEliminarFotoNoticia = () =>
  useMutacionNoticias(({ id, imagenId }: { id: number; imagenId: number }) =>
    servicio.eliminarFotoNoticia(id, imagenId),
  );
