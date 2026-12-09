import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { NoticiaResumen } from '../../types/noticias.types';
import { cn } from '../../utils/cn';
import { subirAlInicio } from './CabeceraVolver';
import { TarjetaNoticia } from './TarjetaNoticia';

// Novedades recientes en la portada; sin publicaciones no se muestra.
// El fondo lo decide la página para no repetir el de la sección anterior.
export function FranjaNoticias({ noticias, rosado }: { noticias: NoticiaResumen[]; rosado: boolean }) {
  if (noticias.length === 0) return null;
  return (
    <section
      id="noticias"
      aria-labelledby="noticias-titulo"
      className={cn('scroll-mt-16 py-12', rosado ? 'bg-acento-50' : 'bg-superficie')}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-2">
            <p className="flex items-center gap-3 text-sm font-semibold text-marca-700">
              <span aria-hidden className="costura w-10" />
              Novedades
            </p>
            <h2 id="noticias-titulo" className="text-2xl font-extrabold text-texto sm:text-3xl">
              Noticias y consejos
            </h2>
          </div>
          <Link
            to="/noticias"
            onClick={subirAlInicio}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-marca-100 bg-superficie px-5 text-sm font-semibold whitespace-nowrap text-marca-700 transition-colors hover:border-marca-700 hover:bg-marca-50"
          >
            Ver todas
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {noticias.map((noticia) => (
            <li key={noticia.slug}>
              <TarjetaNoticia noticia={noticia} nivel="h3" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
