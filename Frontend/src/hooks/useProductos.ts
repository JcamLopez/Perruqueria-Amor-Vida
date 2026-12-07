import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarProducto,
  cambiarEstadoProducto,
  crearProducto,
  eliminarImagenProducto,
  listarProductos,
  subirImagenProducto,
} from '../services/productos.service';
import type { FiltrosProductos, ProductoPayload } from '../types/inventario.types';
import { CLAVE_CATEGORIAS, CLAVE_PRODUCTOS, CLAVE_PROMOCIONES } from './clavesConsulta';

export function useProductos(filtros: FiltrosProductos, habilitado = true) {
  return useQuery({
    queryKey: [...CLAVE_PRODUCTOS, 'lista', filtros],
    queryFn: ({ signal }) => listarProductos(filtros, signal),
    placeholderData: keepPreviousData,
    enabled: habilitado,
  });
}

// Promociones muestran nombre y precio; las categorías, su conteo de productos.
function useInvalidarProductos() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [CLAVE_PRODUCTOS, CLAVE_CATEGORIAS, CLAVE_PROMOCIONES].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
}

export function useCrearProducto() {
  const invalidar = useInvalidarProductos();
  return useMutation({ mutationFn: (datos: ProductoPayload) => crearProducto(datos), onSettled: invalidar });
}

export function useActualizarProducto() {
  const invalidar = useInvalidarProductos();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: ProductoPayload }) => actualizarProducto(id, datos),
    onSettled: invalidar,
  });
}

export function useCambiarEstadoProducto() {
  const invalidar = useInvalidarProductos();
  return useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) => cambiarEstadoProducto(id, activo),
    onSettled: invalidar,
  });
}

export function useSubirImagenProducto() {
  const invalidar = useInvalidarProductos();
  return useMutation({
    mutationFn: ({ id, imagen }: { id: number; imagen: File }) => subirImagenProducto(id, imagen),
    onSettled: invalidar,
  });
}

export function useEliminarImagenProducto() {
  const invalidar = useInvalidarProductos();
  return useMutation({ mutationFn: (id: number) => eliminarImagenProducto(id), onSettled: invalidar });
}
