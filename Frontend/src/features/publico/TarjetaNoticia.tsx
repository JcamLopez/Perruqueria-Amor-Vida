import { Newspaper } from 'lucide-react';
import { Link } from 'react-router-dom';
import { urlArchivoPublico } from '../../config/env';
import type { NoticiaResumen } from '../../types/noticias.types';
import { portadaYoutube } from '../../utils/enlaces';
import { formatearFechaCalendario } from '../../utils/fechas';
import { subirAlInicio } from './CabeceraVolver';

// Toda la tarjeta es clicable gracias al enlace del título.
export function TarjetaNoticia({ noticia, nivel: Titulo }: { noticia: NoticiaResumen; nivel: 'h2' | 'h3' }) {
  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-tarjeta border border-borde bg-superficie shadow-suave transition duration-300 hover:border-marca-100 hover:shadow-lg hover:shadow-marca-700/10 motion-safe:hover:-translate-y-1">
      <div className="flex aspect-[16/9] items-center justify-center overflow-hidden bg-marca-50 text-marca-700">
        {noticia.imagenUrl || noticia.youtubeId ? (
          <img
            src={noticia.imagenUrl ? urlArchivoPublico(noticia.imagenUrl) : portadaYoutube(noticia.youtubeId ?? '')}
            alt={`Portada: ${noticia.titulo}`}
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <Newspaper aria-hidden className="size-12" />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <time dateTime={noticia.fechaPublicacion} className="text-sm text-texto-suave">
          {formatearFechaCalendario(noticia.fechaPublicacion)}
        </time>
        <Titulo className="text-xl font-bold break-words text-texto">
          <Link
            to={`/noticias/${noticia.slug}`}
            onClick={subirAlInicio}
            className="after:absolute after:inset-0 hover:text-marca-700"
          >
            {noticia.titulo}
          </Link>
        </Titulo>
        <p className="line-clamp-3 text-sm break-words text-texto-suave">{noticia.resumen}</p>
        <span aria-hidden className="mt-auto pt-1 text-sm font-semibold text-marca-700">
          Leer más
        </span>
      </div>
    </article>
  );
}
