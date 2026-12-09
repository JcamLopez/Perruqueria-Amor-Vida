import { ChevronLeft, ChevronRight, Newspaper } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { urlArchivoPublico } from '../../config/env';
import type { NoticiaResumen } from '../../types/noticias.types';
import { cn } from '../../utils/cn';
import { portadaYoutube } from '../../utils/enlaces';
import { formatearFechaCalendario } from '../../utils/fechas';
import { subirAlInicio } from './CabeceraVolver';

const ROTACION_MS = 6000;
const UMBRAL_SWIPE = 40;

const BOTON_FLECHA =
  'relative z-10 flex size-9 items-center justify-center rounded-full border border-borde bg-superficie text-marca-700 transition-colors hover:bg-marca-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-acento-500';

function useReducirMovimiento(): boolean {
  const [reducido, setReducido] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  useEffect(() => {
    const lista = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!lista) return;
    const alCambiar = () => setReducido(lista.matches);
    lista.addEventListener('change', alCambiar);
    return () => lista.removeEventListener('change', alCambiar);
  }, []);
  return reducido;
}

function usePestanaVisible(): boolean {
  const [visible, setVisible] = useState(() => document.visibilityState !== 'hidden');
  useEffect(() => {
    const alCambiar = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', alCambiar);
    return () => document.removeEventListener('visibilitychange', alCambiar);
  }, []);
  return visible;
}

// Novedades recientes, justo bajo el encabezado. Sin noticias no ocupa espacio.
export function CarruselNoticiasSuperior({ noticias }: { noticias: NoticiaResumen[] }) {
  const [indice, setIndice] = useState(0);
  const [mouse, setMouse] = useState(false);
  const [foco, setFoco] = useState(false);
  const [tocando, setTocando] = useState(false);
  const reducido = useReducirMovimiento();
  const visible = usePestanaVisible();
  const inicio = useRef<{ x: number; y: number } | null>(null);
  const huboSwipe = useRef(false);

  const total = noticias.length;
  const posicion = total > 0 ? Math.min(indice, total - 1) : 0;
  const rotando = total > 1 && !reducido && visible && !mouse && !foco && !tocando;

  const ir = (destino: number) => setIndice(((destino % total) + total) % total);

  useEffect(() => {
    if (!rotando) return;
    const espera = window.setTimeout(() => setIndice((actual) => (Math.min(actual, total - 1) + 1) % total), ROTACION_MS);
    return () => window.clearTimeout(espera);
  }, [rotando, posicion, total]);

  const noticia = noticias[posicion];
  if (!noticia) return null;

  const imagen = noticia.imagenUrl ? urlArchivoPublico(noticia.imagenUrl) : noticia.youtubeId ? portadaYoutube(noticia.youtubeId) : null;

  function alPresionar(evento: PointerEvent<HTMLElement>) {
    inicio.current = { x: evento.clientX, y: evento.clientY };
    huboSwipe.current = false;
    if (evento.pointerType !== 'mouse') setTocando(true);
  }
  function alSoltar(evento: PointerEvent<HTMLElement>) {
    setTocando(false);
    const origen = inicio.current;
    inicio.current = null;
    if (!origen || total < 2) return;
    const dx = evento.clientX - origen.x;
    if (Math.abs(dx) >= UMBRAL_SWIPE && Math.abs(dx) > Math.abs(evento.clientY - origen.y) * 1.5) {
      huboSwipe.current = true;
      ir(posicion + (dx < 0 ? 1 : -1));
    }
  }

  return (
    <section
      role="region"
      aria-roledescription="carousel"
      aria-label="Novedades y noticias"
      className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6"
      onMouseEnter={() => setMouse(true)}
      onMouseLeave={() => setMouse(false)}
      onFocusCapture={() => setFoco(true)}
      onBlurCapture={(evento) => {
        if (!evento.currentTarget.contains(evento.relatedTarget)) setFoco(false);
      }}
    >
      <div className="relative overflow-hidden rounded-2xl border border-borde bg-marca-50/60 shadow-suave">
        <article
          key={noticia.slug}
          aria-roledescription="diapositiva"
          aria-label={`${posicion + 1} de ${total}`}
          onPointerDown={alPresionar}
          onPointerUp={alSoltar}
          onPointerCancel={() => {
            setTocando(false);
            inicio.current = null;
          }}
          // Un arrastre horizontal no debe abrir la noticia.
          onClickCapture={(evento) => {
            if (huboSwipe.current) {
              evento.preventDefault();
              evento.stopPropagation();
              huboSwipe.current = false;
            }
          }}
          className="relative grid touch-pan-y grid-cols-1 bg-superficie motion-safe:animate-aparecer md:grid-cols-[2fr_3fr]"
        >
          <div className="flex aspect-[16/9] items-center justify-center overflow-hidden bg-marca-50 text-marca-700 md:aspect-auto md:min-h-60">
            {imagen ? (
              <img
                src={imagen}
                alt={`Portada: ${noticia.titulo}`}
                loading={posicion === 0 ? 'eager' : 'lazy'}
                draggable={false}
                className="size-full object-cover"
              />
            ) : (
              <Newspaper aria-hidden className="size-14" />
            )}
          </div>
          <div className="flex flex-col justify-center gap-2 p-4 md:gap-3 md:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-marca-50 px-3 py-1 text-xs font-semibold text-marca-700">Novedad</span>
              <time dateTime={noticia.fechaPublicacion} className="text-sm text-texto-suave">
                {formatearFechaCalendario(noticia.fechaPublicacion)}
              </time>
            </div>
            <p className="line-clamp-2 min-h-[2lh] text-lg font-bold break-words text-texto md:text-2xl">
              <Link
                to={`/noticias/${noticia.slug}`}
                onClick={subirAlInicio}
                draggable={false}
                className="after:absolute after:inset-0 hover:text-marca-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-acento-500"
              >
                {noticia.titulo}
              </Link>
            </p>
            <p className="line-clamp-2 text-base break-words text-texto-suave max-md:hidden">{noticia.resumen}</p>
            <span aria-hidden className="pt-1 text-sm font-semibold text-marca-700">
              Ver noticia →
            </span>
          </div>
        </article>

        <div className="costura" aria-hidden />

        <div className="flex items-center justify-between gap-3 px-4 py-2.5">
          <Link
            to="/noticias"
            onClick={subirAlInicio}
            className="relative z-10 text-sm font-semibold whitespace-nowrap text-marca-700 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-acento-500"
          >
            <span className="sm:hidden">Ver todas</span>
            <span className="max-sm:hidden">Todas las noticias</span>
          </Link>
          {total > 1 && (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1" role="group" aria-label="Elegir noticia">
                {noticias.map((n, i) => (
                  <button
                    key={n.slug}
                    type="button"
                    aria-label={`Ir a la noticia ${i + 1}`}
                    aria-current={i === posicion ? 'true' : undefined}
                    onClick={() => ir(i)}
                    className="relative z-10 flex size-6 items-center justify-center focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-acento-500"
                  >
                    <span className={cn('block h-2 rounded-full transition-all', i === posicion ? 'w-5 bg-marca-700' : 'w-2 bg-marca-100')} />
                  </button>
                ))}
              </div>
              <button type="button" aria-label="Noticia anterior" onClick={() => ir(posicion - 1)} className={BOTON_FLECHA}>
                <ChevronLeft aria-hidden className="size-5" />
              </button>
              <button type="button" aria-label="Noticia siguiente" onClick={() => ir(posicion + 1)} className={BOTON_FLECHA}>
                <ChevronRight aria-hidden className="size-5" />
              </button>
            </div>
          )}
        </div>
      </div>
      <div aria-live={rotando ? 'off' : 'polite'} className="sr-only">
        {`Noticia ${posicion + 1} de ${total}: ${noticia.titulo}`}
      </div>
    </section>
  );
}
