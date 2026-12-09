import { ExternalLink } from 'lucide-react';
import { analizarEnlaceVideo, NOMBRE_PLATAFORMA, portadaYoutube } from '../../utils/enlaces';

// Plataforma detectada y vista previa del enlace mientras se escribe.
export function VistaVideo({ enlace }: { enlace: string }) {
  const video = analizarEnlaceVideo(enlace);
  if (!video) return null;
  return (
    <div className="flex items-center gap-3 rounded-control border border-borde bg-marca-50 p-3">
      {video.youtubeId && (
        <img
          src={portadaYoutube(video.youtubeId)}
          alt="Vista previa del video"
          className="aspect-video w-28 rounded-control object-cover"
        />
      )}
      <div className="flex min-w-0 flex-col gap-1 text-sm">
        <p className="font-medium text-texto">
          Enlace de {NOMBRE_PLATAFORMA[video.plataforma]}
          {video.plataforma === 'YOUTUBE' && video.vertical && ' Shorts'} reconocido
        </p>
        <a
          href={enlace.trim()}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-marca-700 hover:underline"
        >
          Abrir para comprobar
          <ExternalLink aria-hidden className="size-4" />
        </a>
      </div>
    </div>
  );
}
