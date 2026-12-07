import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarCategoria,
  cambiarEstadoCategoria,
  crearCategoria,
  listarCategorias,
  listarTodasLasCategorias,
} from '../services/categorias.service';
import type { CategoriaPayload, FiltrosCategorias } from '../types/inventario.types';
import { CLAVE_CATEGORIAS, CLAVE_PRODUCTOS } from './clavesConsulta';

export function useCategorias(filtros: FiltrosCategorias) {
  return useQuery({
    queryKey: [...CLAVE_CATEGORIAS, 'lista', filtros],
    queryFn: ({ signal }) => listarCategorias(filtros, signal),
    placeholderData: keepPreviousData,
  });
}

// Todas las categorías, para filtros y formularios.
export function useTodasLasCategorias(habilitado = true) {
  return useQuery({
    queryKey: [...CLAVE_CATEGORIAS, 'todas'],
    queryFn: ({ signal }) => listarTodasLasCategorias(signal),
    enabled: habilitado,
  });
}

// Los productos muestran el nombre y el estado de su categoría: se refrescan juntos.
function useInvalidarCategorias() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [CLAVE_CATEGORIAS, CLAVE_PRODUCTOS].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
}

export function useCrearCategoria() {
  const invalidar = useInvalidarCategorias();
  return useMutation({ mutationFn: (datos: CategoriaPayload) => crearCategoria(datos), onSettled: invalidar });
}

export function useActualizarCategoria() {
  const invalidar = useInvalidarCategorias();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: CategoriaPayload }) => actualizarCategoria(id, datos),
    onSettled: invalidar,
  });
}

export function useCambiarEstadoCategoria() {
  const invalidar = useInvalidarCategorias();
  return useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) => cambiarEstadoCategoria(id, activo),
    onSettled: invalidar,
  });
}
