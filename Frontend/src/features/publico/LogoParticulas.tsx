import { useEffect, useRef } from 'react';

const RUTA_LOGO = '/Logo.jpeg';
// El lienzo sobresale del logo para que las partículas lleguen desde fuera.
const MARGEN_X = 24;
const MARGEN_Y = 96;
const PASO = 3;
const LADO = 2.6;
const RADIO_REPULSION = 56;
const DURACION_VUELO = 1100;
const ESPERA_MAXIMA = 300;

interface Particula {
  x: number;
  y: number;
  vx: number;
  vy: number;
  inicioX: number;
  inicioY: number;
  destinoX: number;
  destinoY: number;
  espera: number;
  fucsia: boolean;
}

// Toma solo los píxeles morados y fucsia del logo; el fondo gris y los bordes de la foto se descartan.
function crearParticulas(imagen: HTMLImageElement, ancho: number, alto: number): Particula[] {
  const muestra = document.createElement('canvas');
  muestra.width = ancho;
  muestra.height = alto;
  const contexto = muestra.getContext('2d', { willReadFrequently: true });
  if (!contexto) return [];
  contexto.drawImage(imagen, 0, 0, ancho, alto);
  const { data } = contexto.getImageData(0, 0, ancho, alto);
  const particulas: Particula[] = [];
  for (let y = 0; y < alto; y += PASO) {
    for (let x = Math.round(ancho * 0.12); x < ancho * 0.88; x += PASO) {
      const i = (y * ancho + x) * 4;
      const rojo = data[i] ?? 255;
      const verde = data[i + 1] ?? 255;
      const azul = data[i + 2] ?? 255;
      if (Math.max(rojo, verde, azul) - Math.min(rojo, verde, azul) < 80) continue;
      const inicioX = Math.random() * (ancho + MARGEN_X * 2);
      const inicioY = Math.random() * (alto + MARGEN_Y * 2);
      particulas.push({
        x: inicioX,
        y: inicioY,
        vx: 0,
        vy: 0,
        inicioX,
        inicioY,
        destinoX: x + MARGEN_X,
        destinoY: y + MARGEN_Y,
        espera: Math.random() * ESPERA_MAXIMA,
        fucsia: rojo > azul,
      });
    }
  }
  return particulas;
}

// Logo que se arma con partículas y luego se funde con la imagen original. Con mouse, al acercarse
// vuelven las partículas y se apartan del cursor. Con "reducir movimiento" solo se ve la imagen.
export function LogoParticulas({ alt }: { alt: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const contenedor = caja.current;
    const canvas = lienzo.current;
    const contexto = canvas?.getContext('2d');
    if (!contenedor || !canvas || !contexto) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const estilos = getComputedStyle(document.documentElement);
    const morado = estilos.getPropertyValue('--color-marca-700');
    const fucsia = estilos.getPropertyValue('--color-acento-500');
    const imagen = new Image();
    let particulas: Particula[] = [];
    let ancho = 0;
    let cuadro = 0;
    let inicio = 0;
    let ensamblado = false;
    let cursor: { x: number; y: number } | null = null;

    // "particulas" muestra el lienzo; "imagen" muestra el logo nítido.
    const mostrar = (modo: 'particulas' | 'imagen') => {
      contenedor.dataset.modo = modo;
    };

    const dibujar = () => {
      contexto.clearRect(0, 0, canvas.width, canvas.height);
      for (const esFucsia of [false, true]) {
        contexto.fillStyle = esFucsia ? fucsia : morado;
        for (const p of particulas) {
          if (p.fucsia === esFucsia) contexto.fillRect(p.x, p.y, LADO, LADO);
        }
      }
    };

    const animar = (ahora: number) => {
      cuadro = 0;
      if (!ensamblado) {
        inicio ||= ahora;
        const transcurrido = ahora - inicio;
        for (const p of particulas) {
          const t = Math.min(Math.max((transcurrido - p.espera) / DURACION_VUELO, 0), 1);
          const avance = 1 - (1 - t) ** 3;
          p.x = p.inicioX + (p.destinoX - p.inicioX) * avance;
          p.y = p.inicioY + (p.destinoY - p.inicioY) * avance;
        }
        dibujar();
        if (transcurrido < DURACION_VUELO + ESPERA_MAXIMA) {
          cuadro = requestAnimationFrame(animar);
        } else {
          ensamblado = true;
          mostrar('imagen');
        }
        return;
      }

      let enMovimiento = false;
      for (const p of particulas) {
        if (cursor) {
          const dx = p.x - cursor.x;
          const dy = p.y - cursor.y;
          const distancia = Math.hypot(dx, dy);
          if (distancia > 0 && distancia < RADIO_REPULSION) {
            const fuerza = (1 - distancia / RADIO_REPULSION) * 3;
            p.vx += (dx / distancia) * fuerza;
            p.vy += (dy / distancia) * fuerza;
          }
        }
        p.vx = (p.vx + (p.destinoX - p.x) * 0.06) * 0.82;
        p.vy = (p.vy + (p.destinoY - p.y) * 0.06) * 0.82;
        p.x += p.vx;
        p.y += p.vy;
        if (Math.abs(p.vx) + Math.abs(p.vy) > 0.05) enMovimiento = true;
      }
      dibujar();
      if (cursor || enMovimiento) cuadro = requestAnimationFrame(animar);
      else mostrar('imagen');
    };

    const preparar = () => {
      const nuevoAncho = Math.round(contenedor.clientWidth);
      const alto = Math.round(contenedor.clientHeight);
      if (!imagen.complete || !imagen.naturalWidth || nuevoAncho === 0 || nuevoAncho === ancho) return;
      ancho = nuevoAncho;
      // Resolución real del dispositivo para que se vea nítido en pantallas Retina.
      const densidad = window.devicePixelRatio || 1;
      canvas.width = Math.round((ancho + MARGEN_X * 2) * densidad);
      canvas.height = Math.round((alto + MARGEN_Y * 2) * densidad);
      contexto.setTransform(densidad, 0, 0, densidad, 0, 0);
      particulas = crearParticulas(imagen, ancho, alto);
      if (ensamblado) {
        for (const p of particulas) {
          p.x = p.destinoX;
          p.y = p.destinoY;
        }
        mostrar('imagen');
      } else {
        mostrar('particulas');
        cuadro ||= requestAnimationFrame(animar);
      }
    };

    const mover = (evento: PointerEvent) => {
      if (!ensamblado || evento.pointerType !== 'mouse') return;
      const marco = canvas.getBoundingClientRect();
      cursor = { x: evento.clientX - marco.left, y: evento.clientY - marco.top };
      mostrar('particulas');
      cuadro ||= requestAnimationFrame(animar);
    };
    const salir = () => {
      cursor = null;
    };

    mostrar('particulas');
    imagen.onload = preparar;
    imagen.onerror = () => mostrar('imagen');
    imagen.src = RUTA_LOGO;
    const observador = new ResizeObserver(preparar);
    observador.observe(contenedor);
    contenedor.addEventListener('pointermove', mover);
    contenedor.addEventListener('pointerleave', salir);
    return () => {
      cancelAnimationFrame(cuadro);
      observador.disconnect();
      imagen.onload = null;
      imagen.onerror = null;
      contenedor.removeEventListener('pointermove', mover);
      contenedor.removeEventListener('pointerleave', salir);
      mostrar('imagen');
    };
  }, []);

  return (
    <div ref={caja} data-modo="imagen" className="group/logo relative w-full">
      <img
        src={RUTA_LOGO}
        alt={alt}
        width={739}
        height={249}
        className="h-auto w-full [clip-path:inset(0_4%)] transition-opacity duration-500 group-data-[modo=particulas]/logo:opacity-0"
      />
      <canvas
        ref={lienzo}
        aria-hidden
        className="pointer-events-none absolute opacity-0 transition-opacity duration-500 group-data-[modo=particulas]/logo:opacity-100"
        style={{
          left: -MARGEN_X,
          top: -MARGEN_Y,
          width: `calc(100% + ${MARGEN_X * 2}px)`,
          height: `calc(100% + ${MARGEN_Y * 2}px)`,
        }}
      />
    </div>
  );
}
