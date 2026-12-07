import type { ResultadoSubidaFoto } from '../types/fotos.types';
import { api } from './api';
import { normalizarErrorBlob } from './mascotas.service';

// Una subida de 5 MB por datos móviles puede tardar más que el timeout general.
const TIMEOUT_ARCHIVOS_MS = 120_000;

export type DestinoFoto = { tipo: 'mascota'; id: number } | { tipo: 'visita'; id: number };

const rutaFoto = (destino: DestinoFoto) =>
  destino.tipo === 'mascota' ? `/mascotas/${destino.id}/foto` : `/ordenes/${destino.id}/foto`;

// El Backend entrega rutas absolutas de la API ("/api/..."); la instancia ya incluye ese prefijo.
const rutaRelativa = (url: string) => url.replace(/^\/api(?=\/)/, '');

// Pide la foto privada como blob: pasa por la sesión, nunca queda una URL pública.
export async function obtenerFotoPrivada(url: string): Promise<Blob> {
  const respuesta = await api
    .get<Blob>(rutaRelativa(url), { responseType: 'blob', timeout: TIMEOUT_ARCHIVOS_MS })
    .catch(normalizarErrorBlob);
  return respuesta.data;
}

export async function subirFoto(
  destino: DestinoFoto,
  archivo: File,
  alProgresar: (porcentaje: number) => void,
): Promise<ResultadoSubidaFoto> {
  const formulario = new FormData();
  formulario.append('foto', archivo);
  const { data } = await api.put<ResultadoSubidaFoto>(rutaFoto(destino), formulario, {
    // La instancia usa JSON por defecto; con multipart el navegador agrega el boundary.
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: TIMEOUT_ARCHIVOS_MS,
    onUploadProgress: (evento) => {
      if (evento.total) {
        alProgresar(Math.round((evento.loaded / evento.total) * 100));
      }
    },
  });
  return data;
}

export async function eliminarFoto(destino: DestinoFoto): Promise<void> {
  await api.delete(rutaFoto(destino));
}
