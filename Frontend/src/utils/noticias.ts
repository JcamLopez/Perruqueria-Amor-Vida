import type { TipoRecomendacion } from '../types/noticias.types';

export const NOTICIAS_POR_PAGINA = 9;
export const MAXIMO_FOTOS_NOTICIA = 5;

export const ETIQUETA_RECOMENDACION: Readonly<Record<TipoRecomendacion, string>> = {
  SERVICIO: 'Servicio',
  PAQUETE: 'Paquete',
  PRODUCTO: 'Producto',
};

// El texto va separado en párrafos por líneas en blanco; se pinta como texto plano, nunca como HTML.
export const parrafos = (contenido: string): string[] =>
  contenido
    .split(/\n\s*\n/)
    .map((parrafo) => parrafo.trim())
    .filter(Boolean);

// Sin número: la persona elige a quién enviarlo.
export const enlaceCompartir = (titulo: string, url: string) =>
  `https://wa.me/?text=${encodeURIComponent(`${titulo} ${url}`)}`;

export const mensajeProductoRecomendado = (nombre: string) =>
  `Hola, vi en sus noticias el producto ${nombre} y quiero saber más.`;
