import type { ResultadoPaginado } from '../types/api.types';
import type { FiltrosProductos, Producto, ProductoPayload } from '../types/inventario.types';
import { api } from './api';

// Una subida por datos móviles puede tardar más que el timeout general.
const TIMEOUT_ARCHIVOS_MS = 120_000;

export async function listarProductos(
  filtros: FiltrosProductos,
  senal?: AbortSignal,
): Promise<ResultadoPaginado<Producto>> {
  const { data } = await api.get<ResultadoPaginado<Producto>>('/productos', { params: filtros, signal: senal });
  return data;
}

export async function crearProducto(datos: ProductoPayload): Promise<Producto> {
  const { data } = await api.post<Producto>('/productos', datos);
  return data;
}

export async function actualizarProducto(id: number, datos: ProductoPayload): Promise<Producto> {
  const { data } = await api.put<Producto>(`/productos/${id}`, datos);
  return data;
}

export async function cambiarEstadoProducto(id: number, activo: boolean): Promise<Producto> {
  const { data } = await api.patch<Producto>(`/productos/${id}/estado`, { activo });
  return data;
}

export async function subirImagenProducto(id: number, imagen: File): Promise<void> {
  const formulario = new FormData();
  formulario.append('imagen', imagen);
  await api.post(`/productos/${id}/imagen`, formulario, {
    // La instancia usa JSON por defecto; con multipart el navegador agrega el boundary.
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: TIMEOUT_ARCHIVOS_MS,
  });
}

export async function eliminarImagenProducto(id: number): Promise<void> {
  await api.delete(`/productos/${id}/imagen`);
}
