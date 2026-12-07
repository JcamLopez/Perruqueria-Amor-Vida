import { ChevronsLeftRight } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { urlArchivoPublico } from '../../config/env';

interface DeslizadorAntesDespuesProps {
  titulo: string;
  antesUrl: string;
  despuesUrl: string;
}

const limitar = (valor: number) => Math.min(100, Math.max(0, valor));

// Vaivén inicial (50 → 62 → 38 → 50 %) para mostrar que el divisor se puede arrastrar.
const DURACION_VAIVEN_MS = 1400;
const AMPLITUD_VAIVEN = 12;
const ESPERA_VAIVEN_MS = 700;

// Comparador interactivo: se arrastra con el dedo o el mouse y se maneja con el teclado.
export function DeslizadorAntesDespues({ titulo, antesUrl, despuesUrl }: DeslizadorAntesDespuesProps) {
  const contenedor = useRef<HTMLDivElement>(null);
  const [posicion, setPosicion] = useState(50);
  const [arrastrando, setArrastrando] = useState(false);
  // Si el visitante ya lo tocó, el vaivén se cancela.
  const interactuado = useRef(false);

  useEffect(() => {
    const nodo = contenedor.current;
    if (!nodo || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let cuadro = 0;
    let espera = 0;
    const animar = () => {
      const inicio = performance.now();
      const paso = (ahora: number) => {
        if (interactuado.current) return;
        const avance = Math.min(1, (ahora - inicio) / DURACION_VAIVEN_MS);
        setPosicion(avance < 1 ? 50 + AMPLITUD_VAIVEN * Math.sin(2 * Math.PI * avance) : 50);
        if (avance < 1) cuadro = requestAnimationFrame(paso);
      };
      cuadro = requestAnimationFrame(paso);
    };
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((entrada) => entrada.isIntersecting)) {
          observador.disconnect();
          espera = window.setTimeout(animar, ESPERA_VAIVEN_MS);
        }
      },
      { threshold: 0.6 },
    );
    observador.observe(nodo);
    return () => {
      observador.disconnect();
      window.clearTimeout(espera);
      cancelAnimationFrame(cuadro);
    };
  }, []);

  function moverA(clienteX: number) {
    const caja = contenedor.current?.getBoundingClientRect();
    if (!caja || caja.width === 0) return;
    setPosicion(limitar(((clienteX - caja.left) / caja.width) * 100));
  }

  function alPresionar(evento: PointerEvent<HTMLDivElement>) {
    if (evento.pointerType === 'mouse' && evento.button !== 0) return;
    interactuado.current = true;
    evento.currentTarget.setPointerCapture(evento.pointerId);
    setArrastrando(true);
    moverA(evento.clientX);
  }

  function alMover(evento: PointerEvent<HTMLDivElement>) {
    if (arrastrando) moverA(evento.clientX);
  }

  function alSoltar() {
    setArrastrando(false);
  }

  function alTeclear(evento: KeyboardEvent<HTMLDivElement>) {
    const paso = evento.shiftKey ? 10 : 5;
    const nuevas: Record<string, number> = {
      ArrowLeft: posicion - paso,
      ArrowDown: posicion - paso,
      ArrowRight: posicion + paso,
      ArrowUp: posicion + paso,
      PageDown: posicion - 20,
      PageUp: posicion + 20,
      Home: 0,
      End: 100,
    };
    const nueva = nuevas[evento.key];
    if (nueva === undefined) return;
    interactuado.current = true;
    evento.preventDefault();
    setPosicion(limitar(nueva));
  }

  const redondeada = Math.round(posicion);

  return (
    <div
      ref={contenedor}
      onPointerDown={alPresionar}
      onPointerMove={alMover}
      onPointerUp={alSoltar}
      onPointerCancel={alSoltar}
      // pan-y: el desplazamiento vertical de la página sigue funcionando en el celular.
      className="relative aspect-[4/3] cursor-ew-resize touch-pan-y overflow-hidden bg-marca-50 select-none"
    >
      <img
        src={urlArchivoPublico(despuesUrl)}
        alt={`Después: ${titulo}`}
        loading="lazy"
        draggable={false}
        className="absolute inset-0 size-full object-cover"
      />
      <img
        src={urlArchivoPublico(antesUrl)}
        alt={`Antes: ${titulo}`}
        loading="lazy"
        draggable={false}
        className="absolute inset-0 size-full object-cover"
        style={{ clipPath: `inset(0 ${100 - posicion}% 0 0)` }}
      />

      <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-superficie/90 px-2.5 py-1 text-xs font-semibold text-texto shadow-sm">
        Antes
      </span>
      <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-superficie/90 px-2.5 py-1 text-xs font-semibold text-marca-700 shadow-sm">
        Después
      </span>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-superficie shadow-[0_0_0_1px_rgb(0_0_0/0.08)]"
        style={{ left: `${posicion}%` }}
      />
      <div
        role="slider"
        tabIndex={0}
        aria-label={`Comparar antes y después: ${titulo}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={redondeada}
        aria-valuetext={`${redondeada} % de la foto de antes visible`}
        onKeyDown={alTeclear}
        className="absolute top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-superficie bg-marca-700 text-white shadow-suave focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-acento-500"
        style={{ left: `${posicion}%` }}
      >
        <ChevronsLeftRight aria-hidden className="size-5" />
      </div>
    </div>
  );
}
