import { useCallback } from 'react';

// Marca el elemento con data-revelado la primera vez que entra en pantalla. El CSS de index.css
// ([data-revelar] y [data-revelar-grupo]) hace la entrada suave, solo si se permite el movimiento.
// Ref por callback: también funciona con elementos que se vuelven a montar (p. ej. al filtrar).
export function useAnimacionEntrada<T extends HTMLElement>() {
  return useCallback((nodo: T | null) => {
    if (!nodo) return;
    const revelar = () => {
      nodo.dataset.revelado = '';
    };
    const sinMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (sinMovimiento || typeof IntersectionObserver === 'undefined') {
      revelar();
      return;
    }
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((entrada) => entrada.isIntersecting)) {
          revelar();
          observador.disconnect();
        }
      },
      // threshold 0: también revela cuadrículas más altas que la pantalla.
      { rootMargin: '0px 0px -8% 0px', threshold: 0 },
    );
    observador.observe(nodo);
    return () => observador.disconnect();
  }, []);
}
