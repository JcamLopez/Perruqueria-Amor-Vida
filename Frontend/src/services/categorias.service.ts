import type { ResultadoPaginado } from '../types/api.types';
import type { Categoria, CategoriaPayload, FiltrosCategorias } from '../types/inventario.types';
import { api } from './api';

export async function listarCategorias(
  filtros: FiltrosCategorias,
  senal?: AbortSignal,
): Promise<ResultadoPaginado<Categoria>> {
  const { data } = await api.get<ResultadoPaginado<Categoria>>('/categorias-productos', {
    params: filtros,
    signal: senal,
  });
  return data;
}

const TAMANO_PAGINA_COMPLETA = 100; // Máximo que admite la API.

export async function listarTodasLasCategorias(senal?: AbortSignal): Promise<Categoria[]> {
  const categorias: Categoria[] = [];
  for (let pagina = 1; ; pagina += 1) {
    const resultado = await listarCategorias({ pagina, porPagina: TAMANO_PAGINA_COMPLETA }, senal);
    categorias.push(...resultado.datos);
    if (resultado.datos.length === 0 || categorias.length >= resultado.total) return categorias;
  }
}

export async function crearCategoria(datos: CategoriaPayload): Promise<Categoria> {
  const { data } = await api.post<Categoria>('/categorias-productos', datos);
  return data;
}

export async function actualizarCategoria(id: number, datos: CategoriaPayload): Promise<Categoria> {
  const { data } = await api.put<Categoria>(`/categorias-productos/${id}`, datos);
  return data;
}

export async function cambiarEstadoCategoria(id: number, activo: boolean): Promise<Categoria> {
  const { data } = await api.patch<Categoria>(`/categorias-productos/${id}/estado`, { activo });
  return data;
}
