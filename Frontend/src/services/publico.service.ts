import type { AnimalPublico } from '../types/adopcion.types';
import type { CatalogoPublico, ResultadoConsulta } from '../types/publico.types';
import { api } from './api';

export async function obtenerCatalogo(senal?: AbortSignal): Promise<CatalogoPublico> {
  const { data } = await api.get<CatalogoPublico>('/publico/catalogo', { signal: senal });
  return data;
}

export async function obtenerAdopcionPublica(senal?: AbortSignal): Promise<AnimalPublico[]> {
  const { data } = await api.get<AnimalPublico[]>('/publico/adopcion', { signal: senal });
  return data;
}

export async function consultarFidelizacion(documento: string): Promise<ResultadoConsulta> {
  const { data } = await api.post<ResultadoConsulta>('/publico/fidelizacion/consultar', { documento });
  return data;
}
