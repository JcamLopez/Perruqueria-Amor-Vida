import { ImageIcon } from 'lucide-react';
import { IconoInstagram, IconoTiktok, IconoYoutube } from '../../components/IconosMarca';
import { urlArchivoPublico } from '../../config/env';
import type { PublicacionPublica } from '../../types/galeria.types';
import { cn } from '../../utils/cn';
import { portadaYoutube } from '../../utils/enlaces';

const ICONO_PLATAFORMA = { YOUTUBE: IconoYoutube, INSTAGRAM: IconoInstagram, TIKTOK: IconoTiktok } as const;

// Imagen representativa de una publicación para el listado del panel.
export function MiniaturaPublicacion({ publicacion, className }: { publicacion: PublicacionPublica; className?: string }) {
  const ruta =
    publicacion.tipo === 'ANTES_DESPUES'
      ? (publicacion.imagenDespuesUrl ?? publicacion.imagenAntesUrl)
      : publicacion.miniaturaUrl;
  const src = ruta
    ? urlArchivoPublico(ruta)
    : publicacion.youtubeId
      ? portadaYoutube(publicacion.youtubeId)
      : null;
  const Icono = publicacion.plataforma ? ICONO_PLATAFORMA[publicacion.plataforma] : ImageIcon;

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-control border border-borde bg-marca-50 text-marca-700/70',
        className,
      )}
    >
      {src ? (
        <img src={src} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <Icono aria-hidden className="size-6" />
      )}
    </div>
  );
}
