import { useCallback, useState } from 'react';

const DURACION_MS = 1300;

// Cuenta de 0 a `valor` cuando el elemento entra en pantalla.
export function useContador<T extends HTMLElement>(valor: number) {
  const [actual, setActual] = useState(0);
  const ref = useCallback(
    (nodo: T | null) => {
      if (!nodo) return undefined;
      const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (sinMovimiento || typeof IntersectionObserver === 'undefined') {
        setActual(valor);
        return undefined;
      }
      let cuadro = 0;
      let inicio = 0;
      const paso = (ahora: number) => {
        inicio ||= ahora;
        const t = Math.min((ahora - inicio) / DURACION_MS, 1);
        setActual(Math.round(valor * (1 - (1 - t) ** 3)));
        if (t < 1) cuadro = requestAnimationFrame(paso);
      };
      const observador = new IntersectionObserver(
        (entradas) => {
          if (!entradas.some((entrada) => entrada.isIntersecting)) return;
          observador.disconnect();
          cuadro = requestAnimationFrame(paso);
        },
        { threshold: 0.6 },
      );
      observador.observe(nodo);
      return () => {
        observador.disconnect();
        cancelAnimationFrame(cuadro);
      };
    },
    [valor],
  );
  return [ref, actual] as const;
}
