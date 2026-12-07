import { useCallback } from 'react';

export interface EstadoScroll {
  // Recorrido acumulado y suavizado, en píxeles: sigue la dirección y velocidad del scroll.
  recorrido: number;
  // 1 cuando el centro del elemento coincide con el centro de la pantalla; 0 en los bordes.
  cercania: number;
}

// Llama a `pintar` en cada cuadro mientras el elemento está en pantalla y hay movimiento.
// `pintar` debe ser estable (definida fuera del componente). No actúa con "reducir movimiento".
export function useProgresoScroll<T extends HTMLElement>(pintar: (nodo: T, estado: EstadoScroll) => void) {
  return useCallback(
    (nodo: T | null) => {
      if (!nodo || typeof IntersectionObserver === 'undefined') return undefined;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
      let visible = false;
      let cuadro = 0;
      let ultimoY = window.scrollY;
      let objetivo = 0;
      let recorrido = 0;

      const paso = () => {
        cuadro = 0;
        recorrido += (objetivo - recorrido) * 0.1;
        const caja = nodo.getBoundingClientRect();
        const distancia = Math.abs(caja.top + caja.height / 2 - window.innerHeight / 2);
        const cercania = Math.max(0, 1 - distancia / (window.innerHeight / 2 + caja.height / 2));
        pintar(nodo, { recorrido, cercania });
        if (Math.abs(objetivo - recorrido) > 0.5) cuadro = requestAnimationFrame(paso);
      };
      const alDesplazar = () => {
        objetivo += window.scrollY - ultimoY;
        ultimoY = window.scrollY;
        if (visible) cuadro ||= requestAnimationFrame(paso);
      };
      const observador = new IntersectionObserver((entradas) => {
        visible = entradas.some((entrada) => entrada.isIntersecting);
        if (visible) cuadro ||= requestAnimationFrame(paso);
      });

      observador.observe(nodo);
      window.addEventListener('scroll', alDesplazar, { passive: true });
      return () => {
        cancelAnimationFrame(cuadro);
        observador.disconnect();
        window.removeEventListener('scroll', alDesplazar);
      };
    },
    [pintar],
  );
}
