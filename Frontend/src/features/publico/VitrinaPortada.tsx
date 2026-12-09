import { CalendarPlus, ChevronLeft, ChevronRight, ChevronsLeftRight, ExternalLink, Pause, Play } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { urlArchivoPublico } from '../../config/env';
import { cn } from '../../utils/cn';
import { NOMBRE_PLATAFORMA } from '../../utils/enlaces';
import { formatearCOP } from '../../utils/moneda';
import { DeslizadorAntesDespues } from './DeslizadorAntesDespues';
import {
  ETIQUETA_FILTRO,
  miniaturaDe,
  type ElementoVitrina,
  type Filtro,
} from './elementosVitrina';
import { PortadaExterna, ReproductorYoutube } from './TarjetaVideo';

const ROTACION_MS = 6000;
const FILTROS: readonly Filtro[] = ['TODO', 'ANTES_DESPUES', 'VIDEO', 'SERVICIO'];

const ETIQUETA_ELEMENTO = (elemento: ElementoVitrina): string => {
  if (elemento.categoria === 'ANTES_DESPUES') return 'Antes y después';
  if (elemento.categoria === 'VIDEO') {
    const { plataforma, vertical } = elemento.publicacion;
    if (!plataforma) return 'Video';
    return plataforma === 'YOUTUBE' && vertical ? 'YouTube Shorts' : NOMBRE_PLATAFORMA[plataforma];
  }
  return elemento.tipo === 'paquete' ? 'Paquete' : 'Servicio';
};

const ENLACE =
  'inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap text-marca-700 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-acento-500';

// Preferencia del sistema (se actualiza si la persona la cambia).
function useMediaQuery(consulta: string): boolean {
  const [coincide, setCoincide] = useState(() => window.matchMedia?.(consulta).matches ?? false);
  useEffect(() => {
    const lista = window.matchMedia?.(consulta);
    if (!lista) return;
    const alCambiar = () => setCoincide(lista.matches);
    lista.addEventListener('change', alCambiar);
    return () => lista.removeEventListener('change', alCambiar);
  }, [consulta]);
  return coincide;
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

function Miniatura({ elemento, activo, onElegir }: { elemento: ElementoVitrina; activo: boolean; onElegir: () => void }) {
  const imagen = miniaturaDe(elemento);
  return (
    <button
      type="button"
      onClick={onElegir}
      aria-label={`${ETIQUETA_ELEMENTO(elemento)}: ${elemento.titulo}`}
      aria-current={activo ? 'true' : undefined}
      data-activa={activo ? '' : undefined}
      className={cn(
        'relative aspect-square size-16 shrink-0 snap-start overflow-hidden rounded-control bg-marca-50 outline-offset-2 transition-opacity focus-visible:outline-3 focus-visible:outline-acento-500 lg:size-auto lg:w-full',
        activo ? 'ring-2 ring-marca-700 ring-offset-2 ring-offset-superficie' : 'opacity-75 hover:opacity-100',
      )}
    >
      {imagen && <img src={imagen} alt="" loading="lazy" draggable={false} className="size-full object-cover" />}
      {elemento.categoria === 'VIDEO' && (
        <span aria-hidden className="absolute inset-0 flex items-center justify-center">
          <span className="flex size-7 items-center justify-center rounded-full bg-superficie/95 text-marca-700 shadow-suave">
            <Play className="ml-0.5 size-3.5 fill-current" />
          </span>
        </span>
      )}
      {elemento.categoria === 'ANTES_DESPUES' && (
        <span
          aria-hidden
          className="absolute bottom-1 left-1 flex size-6 items-center justify-center rounded-full bg-superficie/95 text-marca-700 shadow-suave"
        >
          <ChevronsLeftRight className="size-3.5" />
        </span>
      )}
    </button>
  );
}

interface Contenido {
  elemento: ElementoVitrina;
  prioritaria: boolean;
  onReproducir: () => void;
  onArrastre: (activo: boolean) => void;
}

// Lo que se ve en el visor 4:3; todo se ajusta con object-cover sin deformarse.
function ContenidoVisor({ elemento, prioritaria, onReproducir, onArrastre }: Contenido) {
  if (elemento.categoria === 'ANTES_DESPUES') {
    return (
      <div
        data-comparador
        // Mientras se arrastra el divisor, la rotación espera.
        onPointerDown={() => onArrastre(true)}
        className="absolute inset-0 [&>div]:aspect-auto [&>div]:size-full"
      >
        <DeslizadorAntesDespues titulo={elemento.titulo} antesUrl={elemento.antes} despuesUrl={elemento.despues} />
      </div>
    );
  }
  if (elemento.categoria === 'VIDEO') {
    const { publicacion } = elemento;
    return publicacion.plataforma === 'YOUTUBE' && publicacion.youtubeId ? (
      <ReproductorYoutube publicacion={publicacion} youtubeId={publicacion.youtubeId} onReproducir={onReproducir} />
    ) : (
      <PortadaExterna publicacion={publicacion} />
    );
  }
  return (
    <img
      src={urlArchivoPublico(elemento.imagen)}
      alt={`${ETIQUETA_ELEMENTO(elemento)}: ${elemento.titulo}`}
      loading={prioritaria ? 'eager' : 'lazy'}
      fetchPriority={prioritaria ? 'high' : 'auto'}
      draggable={false}
      className="absolute inset-0 size-full object-cover"
    />
  );
}

function PieVisor({ elemento, agendar, hayGaleria }: { elemento: ElementoVitrina; agendar: boolean; hayGaleria: boolean }) {
  let enlace: React.ReactNode = null;
  if (elemento.categoria === 'SERVICIO') {
    enlace = agendar && (
      <Link to={`/agendar?${elemento.tipo}=${elemento.id}`} className={ENLACE}>
        <CalendarPlus aria-hidden className="size-4" />
        Agendar este servicio →
      </Link>
    );
  } else if (elemento.categoria === 'VIDEO' && elemento.publicacion.plataforma !== 'YOUTUBE' && elemento.publicacion.videoUrl) {
    enlace = (
      <a href={elemento.publicacion.videoUrl} target="_blank" rel="noopener noreferrer" className={ENLACE}>
        Ver en {elemento.publicacion.plataforma ? NOMBRE_PLATAFORMA[elemento.publicacion.plataforma] : 'su sitio'}
        <ExternalLink aria-hidden className="size-4" />
        <span className="sr-only">(se abre en una pestaña nueva)</span>
      </a>
    );
  } else if (hayGaleria) {
    enlace = (
      <a href="#galeria" className={ENLACE}>
        Ver toda la galería ↓
      </a>
    );
  }
  const precio =
    elemento.categoria === 'SERVICIO' ? (elemento.promocion?.precioPromocional ?? elemento.precio) : null;

  return (
    <div className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-marca-700">{ETIQUETA_ELEMENTO(elemento)}</p>
        <p className="truncate text-base font-bold text-texto">{elemento.titulo}</p>
        {precio !== null && elemento.categoria === 'SERVICIO' && (
          <p className="text-sm text-texto-suave tabular-nums">
            {elemento.promocion?.precioPromocional != null && <s className="mr-1.5">{formatearCOP(elemento.precio)}</s>}
            <span className="font-semibold text-texto">{formatearCOP(precio)}</span>
          </p>
        )}
      </div>
      {enlace}
    </div>
  );
}

interface VitrinaPortadaProps {
  elementos: ElementoVitrina[];
  // Hay servicios o paquetes para agendar en línea.
  agendar: boolean;
}

// Trabajos reales del negocio: visor grande con miniaturas, filtros y rotación suave.
export function VitrinaPortada({ elementos, agendar }: VitrinaPortadaProps) {
  const [filtro, setFiltro] = useState<Filtro>('TODO');
  const [indice, setIndice] = useState(0);
  // Pausas: manual (botón o toque), mouse, foco, video en reproducción y arrastre del comparador.
  const [detenida, setDetenida] = useState(false);
  const [mouse, setMouse] = useState(false);
  const [foco, setFoco] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [reproduciendo, setReproduciendo] = useState<string | null>(null);
  const reducido = useMediaQuery('(prefers-reduced-motion: reduce)');
  const visible = usePestanaVisible();
  const tira = useRef<HTMLDivElement>(null);

  const filtros = FILTROS.filter((f) => f === 'TODO' || elementos.some((e) => e.categoria === f));
  const lista = useMemo(
    () => (filtro === 'TODO' ? elementos : elementos.filter((e) => e.categoria === filtro)),
    [elementos, filtro],
  );
  const total = lista.length;
  const activo = lista[Math.min(indice, total - 1)];
  const posicion = Math.min(indice, total - 1);

  const puedeRotar = total > 1 && !reducido;
  const rotando = puedeRotar && !detenida && !mouse && !foco && !arrastrando && visible && reproduciendo !== activo?.clave;

  const ir = (destino: number) => setIndice(((destino % total) + total) % total);

  useEffect(() => {
    if (!rotando) return;
    const espera = window.setTimeout(() => ir(posicion + 1), ROTACION_MS);
    return () => window.clearTimeout(espera);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rotando, posicion, total]);

  // Al soltar el puntero, termina el arrastre (el comparador captura el puntero).
  useEffect(() => {
    const soltar = () => setArrastrando(false);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
    return () => {
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
    };
  }, []);

  // Deja a la vista la miniatura activa dentro de su tira, sin mover la página.
  useEffect(() => {
    const contenedor = tira.current;
    const miniatura = contenedor?.querySelector<HTMLElement>('[data-activa]');
    if (!contenedor || !miniatura) return;
    const vertical = contenedor.scrollHeight > contenedor.clientHeight + 1 && contenedor.scrollWidth <= contenedor.clientWidth + 1;
    const comportamiento = reducido ? 'auto' : 'smooth';
    if (vertical) {
      contenedor.scrollTo({ top: miniatura.offsetTop - (contenedor.clientHeight - miniatura.offsetHeight) / 2, behavior: comportamiento });
    } else {
      contenedor.scrollTo({ left: miniatura.offsetLeft - (contenedor.clientWidth - miniatura.offsetWidth) / 2, behavior: comportamiento });
    }
  }, [posicion, filtro, reducido]);

  if (!activo) return null;

  function alTeclear(evento: KeyboardEvent<HTMLElement>) {
    if (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') return;
    // El comparador usa estas flechas para mover su divisor.
    if ((evento.target as HTMLElement).closest('[role="slider"], input, select, textarea')) return;
    evento.preventDefault();
    ir(posicion + (evento.key === 'ArrowRight' ? 1 : -1));
  }

  return (
    <section
      role="region"
      aria-roledescription="carrusel"
      aria-label="Trabajos realizados"
      onKeyDown={alTeclear}
      onMouseEnter={() => setMouse(true)}
      onMouseLeave={() => setMouse(false)}
      onFocusCapture={() => setFoco(true)}
      onBlurCapture={(evento) => {
        if (!evento.currentTarget.contains(evento.relatedTarget)) setFoco(false);
      }}
      // Un toque en pantalla táctil detiene la rotación hasta que se reanude con el botón.
      onPointerDown={(evento) => {
        if (evento.pointerType !== 'mouse') setDetenida(true);
      }}
      className="flex min-w-0 flex-col overflow-hidden rounded-modal border border-borde bg-superficie shadow-suave"
    >
      {filtros.length > 2 && (
        <div role="group" aria-label="Filtrar trabajos" className="flex gap-2 overflow-x-auto border-b border-borde p-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {filtros.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filtro === f}
              onClick={() => {
                setFiltro(f);
                setIndice(0);
              }}
              className={cn(
                'inline-flex h-9 shrink-0 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-acento-500',
                filtro === f
                  ? 'border-marca-700 bg-marca-700 text-white'
                  : 'border-marca-100 bg-superficie text-marca-700 hover:border-marca-700 hover:bg-marca-50',
              )}
            >
              {ETIQUETA_FILTRO[f]}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 p-3 lg:grid-cols-[4.5rem_minmax(0,1fr)] lg:grid-rows-[auto_auto] lg:gap-x-3 lg:gap-y-0">
        <div className="relative aspect-[4/3] overflow-hidden rounded-control bg-marca-50 lg:col-start-2 lg:row-start-1">
          <div key={activo.clave} className="absolute inset-0 motion-safe:animate-aparecer">
            <ContenidoVisor
              elemento={activo}
              prioritaria={posicion === 0}
              onReproducir={() => setReproduciendo(activo.clave)}
              onArrastre={setArrastrando}
            />
          </div>
          {total > 1 && (
            <>
              <button
                type="button"
                aria-label="Anterior"
                onClick={() => ir(posicion - 1)}
                className="absolute top-1/2 left-2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-superficie/95 text-marca-700 shadow-suave transition-colors hover:bg-marca-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-acento-500"
              >
                <ChevronLeft aria-hidden className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Siguiente"
                onClick={() => ir(posicion + 1)}
                className="absolute top-1/2 right-2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-superficie/95 text-marca-700 shadow-suave transition-colors hover:bg-marca-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-acento-500"
              >
                <ChevronRight aria-hidden className="size-5" />
              </button>
            </>
          )}
          {puedeRotar && (
            <button
              type="button"
              aria-label={detenida ? 'Reanudar el cambio automático' : 'Pausar el cambio automático'}
              onClick={() => setDetenida((valor) => !valor)}
              className="absolute right-2 bottom-2 flex size-9 items-center justify-center rounded-full bg-superficie/95 text-marca-700 shadow-suave transition-colors hover:bg-marca-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-acento-500"
            >
              {detenida ? <Play aria-hidden className="ml-0.5 size-4 fill-current" /> : <Pause aria-hidden className="size-4 fill-current" />}
            </button>
          )}
        </div>

        {total > 1 && (
          <div className="relative lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <div
              ref={tira}
              role="group"
              aria-label="Miniaturas"
              className="flex snap-x gap-2 overflow-x-auto px-0.5 py-1 lg:absolute lg:inset-0 lg:snap-y lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto lg:p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {lista.map((elemento, i) => (
                <Miniatura key={elemento.clave} elemento={elemento} activo={i === posicion} onElegir={() => ir(i)} />
              ))}
            </div>
          </div>
        )}

        <div aria-live={rotando ? 'off' : 'polite'} className="lg:col-start-2 lg:row-start-2 [&>div]:px-1">
          <PieVisor elemento={activo} agendar={agendar} hayGaleria={elementos.some((e) => e.categoria !== 'SERVICIO')} />
        </div>
      </div>
    </section>
  );
}
