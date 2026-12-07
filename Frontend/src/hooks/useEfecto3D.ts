import { useCallback } from 'react';

const INCLINACION_MAXIMA = 6;
// Solo con mouse o trackpad y si el sistema permite el movimiento.
const CONSULTA = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

// Inclina la tarjeta hacia el cursor escribiendo variables CSS, sin volver a renderizar React.
// El elemento observado no se transforma (el área del cursor queda estable); el CSS de
// index.css (.tarjeta-3d) mueve la capa interna.
export function useEfecto3D<T extends HTMLElement>() {
  return useCallback((nodo: T | null) => {
    if (!nodo) return undefined;
    let cuadro = 0;
    let x = 0;
    let y = 0;

    const pintar = () => {
      cuadro = 0;
      const caja = nodo.getBoundingClientRect();
      if (caja.width === 0 || caja.height === 0) return;
      const horizontal = Math.min(Math.max((x - caja.left) / caja.width, 0), 1) - 0.5;
      const vertical = Math.min(Math.max((y - caja.top) / caja.height, 0), 1) - 0.5;
      nodo.style.setProperty('--giro-x', `${(-vertical * 2 * INCLINACION_MAXIMA).toFixed(2)}deg`);
      nodo.style.setProperty('--giro-y', `${(horizontal * 2 * INCLINACION_MAXIMA).toFixed(2)}deg`);
      nodo.dataset.elevada = '';
    };
    const mover = (evento: PointerEvent) => {
      if (evento.pointerType !== 'mouse' || !window.matchMedia(CONSULTA).matches) return;
      x = evento.clientX;
      y = evento.clientY;
      cuadro ||= requestAnimationFrame(pintar);
    };
    const salir = () => {
      cancelAnimationFrame(cuadro);
      cuadro = 0;
      delete nodo.dataset.elevada;
    };

    nodo.addEventListener('pointermove', mover);
    nodo.addEventListener('pointerleave', salir);
    return () => {
      salir();
      nodo.removeEventListener('pointermove', mover);
      nodo.removeEventListener('pointerleave', salir);
    };
  }, []);
}
