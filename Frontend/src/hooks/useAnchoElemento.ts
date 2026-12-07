import { useEffect, useRef, useState } from 'react';

// Ancho actual (en px) de un elemento, para dibujar gráficos SVG al tamaño real y mantener el texto legible.
export function useAnchoElemento<T extends HTMLElement>(anchoInicial = 320) {
  const referencia = useRef<T>(null);
  const [ancho, setAncho] = useState(anchoInicial);

  useEffect(() => {
    const elemento = referencia.current;
    if (!elemento) return;
    setAncho(Math.round(elemento.getBoundingClientRect().width) || anchoInicial);
    const observador = new ResizeObserver(([entrada]) => {
      if (entrada) setAncho(Math.round(entrada.contentRect.width) || anchoInicial);
    });
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [anchoInicial]);

  return { referencia, ancho };
}
