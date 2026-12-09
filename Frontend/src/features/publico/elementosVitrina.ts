import { urlArchivoPublico } from '../../config/env';
import type { PublicacionPublica } from '../../types/galeria.types';
import type { CatalogoPublico, PromocionDeItem } from '../../types/publico.types';
import { portadaYoutube } from '../../utils/enlaces';

export type Categoria = 'ANTES_DESPUES' | 'VIDEO' | 'SERVICIO';
export type Filtro = 'TODO' | Categoria;

export type ElementoVitrina =
  | { clave: string; categoria: 'ANTES_DESPUES'; titulo: string; antes: string; despues: string }
  | { clave: string; categoria: 'VIDEO'; titulo: string; publicacion: PublicacionPublica }
  | {
      clave: string;
      categoria: 'SERVICIO';
      titulo: string;
      tipo: 'servicio' | 'paquete';
      id: number;
      imagen: string;
      precio: number;
      promocion: PromocionDeItem | null;
    };

export const ETIQUETA_FILTRO: Readonly<Record<Filtro, string>> = {
  TODO: 'Todo',
  ANTES_DESPUES: 'Antes y después',
  VIDEO: 'Videos',
  SERVICIO: 'Servicios',
};

// Solo lo que tiene foto o video: la galería en su orden, y luego servicios y paquetes.
export function elementosVitrina(catalogo: CatalogoPublico): ElementoVitrina[] {
  const galeria = catalogo.galeria.flatMap((publicacion): ElementoVitrina[] => {
    if (publicacion.tipo === 'ANTES_DESPUES' && publicacion.imagenAntesUrl && publicacion.imagenDespuesUrl) {
      return [
        {
          clave: `ad-${publicacion.id}`,
          categoria: 'ANTES_DESPUES',
          titulo: publicacion.titulo,
          antes: publicacion.imagenAntesUrl,
          despues: publicacion.imagenDespuesUrl,
        },
      ];
    }
    if (publicacion.tipo === 'VIDEO' && publicacion.videoUrl && publicacion.plataforma) {
      return [{ clave: `video-${publicacion.id}`, categoria: 'VIDEO', titulo: publicacion.titulo, publicacion }];
    }
    return [];
  });
  const items = (tipo: 'servicio' | 'paquete', lista: CatalogoPublico['servicios']): ElementoVitrina[] =>
    lista.flatMap((item) =>
      item.imagenUrl
        ? [
            {
              clave: `${tipo}-${item.id}`,
              categoria: 'SERVICIO' as const,
              titulo: item.nombre,
              tipo,
              id: item.id,
              imagen: item.imagenUrl,
              precio: item.precio,
              promocion: item.promocion,
            },
          ]
        : [],
    );
  return [...galeria, ...items('servicio', catalogo.servicios), ...items('paquete', catalogo.paquetes)];
}

// Imagen pequeña de cada elemento (null: se dibuja el ícono de la plataforma).
export function miniaturaDe(elemento: ElementoVitrina): string | null {
  switch (elemento.categoria) {
    case 'ANTES_DESPUES':
      return urlArchivoPublico(elemento.despues);
    case 'SERVICIO':
      return urlArchivoPublico(elemento.imagen);
    case 'VIDEO': {
      const { miniaturaUrl, youtubeId } = elemento.publicacion;
      if (miniaturaUrl) return urlArchivoPublico(miniaturaUrl);
      return youtubeId ? portadaYoutube(youtubeId) : null;
    }
  }
}
