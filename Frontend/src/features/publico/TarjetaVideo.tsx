import { ExternalLink, Play } from 'lucide-react';
import { useState } from 'react';
import { IconoInstagram, IconoTiktok, IconoYoutube } from '../../components/IconosMarca';
import { urlArchivoPublico } from '../../config/env';
import { cn } from '../../utils/cn';
import type { PublicacionPublica } from '../../types/galeria.types';
import { embebidoYoutube, NOMBRE_PLATAFORMA, portadaYoutube } from '../../utils/enlaces';

export type VideoMostrable = Pick<
  PublicacionPublica,
  'titulo' | 'descripcion' | 'videoUrl' | 'plataforma' | 'youtubeId' | 'vertical' | 'miniaturaUrl'
>;

const ICONO_PLATAFORMA = { YOUTUBE: IconoYoutube, INSTAGRAM: IconoInstagram, TIKTOK: IconoTiktok } as const;

// YouTube: fachada con portada y el reproductor sin cookies solo al hacer clic.
export function ReproductorYoutube({
  publicacion,
  youtubeId,
  onReproducir,
}: {
  publicacion: VideoMostrable;
  youtubeId: string;
  // Avisa al padre (p. ej. para detener una rotación automática).
  onReproducir?: () => void;
}) {
  const [reproduciendo, setReproduciendo] = useState(false);
  const portada = publicacion.miniaturaUrl ? urlArchivoPublico(publicacion.miniaturaUrl) : portadaYoutube(youtubeId);

  if (reproduciendo) {
    return (
      <iframe
        src={embebidoYoutube(youtubeId)}
        title={`Video: ${publicacion.titulo}`}
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        className="absolute inset-0 size-full border-0 bg-texto"
      />
    );
  }
  return (
    <button
      type="button"
      onClick={() => {
        setReproduciendo(true);
        onReproducir?.();
      }}
      aria-label={`Reproducir video: ${publicacion.titulo}`}
      className="group absolute inset-0 focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-acento-500"
    >
      <img
        src={portada}
        alt=""
        loading="lazy"
        className={cn(
          'size-full object-cover transition-transform duration-500',
          // La portada de YouTube (4:3) trae franjas negras alrededor del video 16:9: se amplía 4/3 para ocultarlas.
          publicacion.miniaturaUrl
            ? 'motion-safe:group-hover:scale-105'
            : 'scale-[1.34] motion-safe:group-hover:scale-[1.4]',
        )}
      />
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-superficie/95 text-marca-700 shadow-suave transition-transform motion-safe:group-hover:scale-110">
          <Play aria-hidden className="ml-1 size-7 fill-current" />
        </span>
      </span>
    </button>
  );
}

// Instagram y TikTok bloquean la reproducción incrustada en muchos celulares: se abren en su app o pestaña.
export function PortadaExterna({ publicacion }: { publicacion: VideoMostrable }) {
  const Icono = publicacion.plataforma ? ICONO_PLATAFORMA[publicacion.plataforma] : Play;
  return (
    <a
      href={publicacion.videoUrl ?? undefined}
      target="_blank"
      rel="noopener noreferrer"
      tabIndex={-1}
      aria-hidden
      className="group absolute inset-0"
    >
      {publicacion.miniaturaUrl ? (
        <img
          src={urlArchivoPublico(publicacion.miniaturaUrl)}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
        />
      ) : (
        <span className="flex size-full flex-col items-center justify-center gap-4 bg-marca-50 text-marca-700">
          <span className="flex size-20 items-center justify-center rounded-full bg-superficie shadow-suave">
            <Icono className="size-9" />
          </span>
          <span className="costura w-16" />
        </span>
      )}
      {publicacion.miniaturaUrl && (
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-superficie/95 text-marca-700 shadow-suave">
            <Play aria-hidden className="ml-1 size-7 fill-current" />
          </span>
        </span>
      )}
    </a>
  );
}

export function TarjetaVideo({
  publicacion,
  nivel: Titulo = 'h3',
}: {
  publicacion: VideoMostrable;
  nivel?: 'h2' | 'h3';
}) {
  const plataforma = publicacion.plataforma;
  if (!plataforma || !publicacion.videoUrl) return null;
  const nombrePlataforma = NOMBRE_PLATAFORMA[plataforma];
  const Icono = ICONO_PLATAFORMA[plataforma];
  const esYoutube = plataforma === 'YOUTUBE' && publicacion.youtubeId !== null;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-tarjeta border border-borde bg-superficie shadow-suave transition duration-300 motion-safe:hover:-translate-y-1 hover:border-marca-100 hover:shadow-lg hover:shadow-marca-700/10">
      {/* Proporción 4:3 uniforme: un Short o un Reel se ajusta dentro del mismo recuadro. */}
      <div className="relative aspect-[4/3] overflow-hidden bg-marca-50">
        {esYoutube && publicacion.youtubeId ? (
          <ReproductorYoutube publicacion={publicacion} youtubeId={publicacion.youtubeId} />
        ) : (
          <PortadaExterna publicacion={publicacion} />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-marca-700">
          <Icono className="size-4" />
          {plataforma === 'YOUTUBE' && publicacion.vertical ? 'YouTube Shorts' : nombrePlataforma}
        </p>
        <Titulo className="text-lg leading-snug font-bold text-texto">{publicacion.titulo}</Titulo>
        {publicacion.descripcion && <p className="text-sm text-texto-suave">{publicacion.descripcion}</p>}
        {!esYoutube && (
          <a
            href={publicacion.videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-auto inline-flex h-11 items-center justify-center gap-2 self-start rounded-full border border-marca-100 px-5 text-sm font-semibold whitespace-nowrap text-marca-700 transition-colors hover:border-marca-700 hover:bg-marca-50"
          >
            Ver en {nombrePlataforma}
            <ExternalLink aria-hidden className="size-4" />
            <span className="sr-only">(se abre en una pestaña nueva)</span>
          </a>
        )}
      </div>
    </article>
  );
}
