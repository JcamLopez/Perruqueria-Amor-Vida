import type { PlataformaVideo } from '../utils/enlaces';

export type TipoPublicacion = 'ANTES_DESPUES' | 'VIDEO';
export type CampoImagenGaleria = 'antes' | 'despues' | 'miniatura';

// Lo que publica /api/publico/catalogo (sin estados internos).
export interface PublicacionPublica {
  id: number;
  tipo: TipoPublicacion;
  titulo: string;
  descripcion: string | null;
  imagenAntesUrl: string | null;
  imagenDespuesUrl: string | null;
  miniaturaUrl: string | null;
  videoUrl: string | null;
  plataforma: PlataformaVideo | null;
  youtubeId: string | null;
  vertical: boolean;
}

export interface PublicacionGaleria extends PublicacionPublica {
  orden: number;
  visiblePublico: boolean;
  activo: boolean;
  // Antes y Después solo se publica con las dos fotos.
  completa: boolean;
  creadoEn: string;
  actualizadoEn: string;
}

export interface CrearPublicacionPayload {
  tipo: TipoPublicacion;
  titulo: string;
  descripcion: string | null;
  visiblePublico: boolean;
  videoUrl?: string;
}

export type ActualizarPublicacionPayload = Omit<CrearPublicacionPayload, 'tipo'>;
