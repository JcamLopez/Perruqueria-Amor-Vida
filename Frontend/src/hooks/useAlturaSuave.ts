import { useCallback } from 'react';

const DURACION_MS = 300;

// Anima el cambio de altura de un bloque (p. ej. al filtrar) para que lo de abajo no salte.
// La referencia va en el contenido; la altura se anima en su elemento padre.
export function useAlturaSuave<T extends HTMLElement>() {
  return useCallback((contenido: T | null) => {
    const caja = contenido?.parentElement;
    if (!contenido || !caja || typeof ResizeObserver === 'undefined') return undefined;
    let altura = contenido.offsetHeight;
    let ancho = contenido.offsetWidth;
    let temporizador = 0;

    const soltar = () => {
      caja.style.height = '';
      caja.style.overflow = '';
      caja.style.transition = '';
    };
    const observador = new ResizeObserver(() => {
      const anterior = caja.style.height ? caja.offsetHeight : altura;
      const nueva = contenido.offsetHeight;
      // Un cambio de ancho es un giro o redimensión de ventana: ahí no se anima.
      const mismoAncho = ancho === contenido.offsetWidth;
      altura = nueva;
      ancho = contenido.offsetWidth;
      if (!mismoAncho || anterior === nueva) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      window.clearTimeout(temporizador);
      caja.style.transition = 'none';
      caja.style.overflow = 'hidden';
      caja.style.height = `${anterior}px`;
      void caja.offsetHeight; // Fija el punto de partida antes de la transición.
      caja.style.transition = `height ${DURACION_MS}ms ease`;
      caja.style.height = `${nueva}px`;
      temporizador = window.setTimeout(soltar, DURACION_MS + 30);
    });
    observador.observe(contenido);
    return () => {
      observador.disconnect();
      window.clearTimeout(temporizador);
      soltar();
    };
  }, []);
}
