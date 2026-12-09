import type { PlataformaVideo } from '../utils/enlaces';
import type { PromocionDeItem } from './publico.types';

export type TipoRecomendacion = 'SERVICIO' | 'PAQUETE' | 'PRODUCTO';

export interface NoticiaResumen {
  slug: string;
  titulo: string;
  resumen: string;
  imagenUrl: string | null;
  // Respaldo cuando no hay portada: miniatura de YouTube.
  youtubeId: string | null;
  fechaPublicacion: string;
}

export interface VideoNoticia {
  videoUrl: string;
  plataforma: PlataformaVideo;
  youtubeId: string | null;
  vertical: boolean;
}

export interface RecomendacionPublica {
  tipo: TipoRecomendacion;
  id: number;
  nombre: string;
  precio: number;
  imagenUrl: string | null;
  promocion: PromocionDeItem | null;
}

export type NoticiaPublica = NoticiaResumen & {
  contenido: string;
  video: VideoNoticia | null;
  imagenes: string[];
  recomendacion: RecomendacionPublica | null;
};

export interface PaginaNoticiasPublicas {
  datos: NoticiaResumen[];
  total: number;
  pagina: number;
  porPagina: number;
}

export type Noticia = NoticiaResumen & {
  id: number;
  contenido: string;
  videoUrl: string | null;
  imagenes: Array<{ id: number; url: string }>;
  recomendacion: { tipo: TipoRecomendacion; id: number; nombre: string; activo: boolean } | null;
  programada: boolean;
  orden: number;
  visiblePublico: boolean;
  activo: boolean;
};

export interface NoticiaPayload {
  titulo: string;
  resumen: string;
  contenido: string;
  videoUrl: string;
  recomendacion: { tipo: TipoRecomendacion; id: number } | null;
  fechaPublicacion: string;
  visiblePublico: boolean;
}

export type Recomendables = Record<TipoRecomendacion, Array<{ id: number; nombre: string }>>;
