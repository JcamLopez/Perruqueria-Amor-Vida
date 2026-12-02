import { useId, useRef, type KeyboardEvent } from 'react';
import { cn } from '../../utils/cn';

export interface OpcionSegmento<T extends string> {
  valor: T;
  etiqueta: string;
}

interface ControlSegmentadoProps<T extends string> {
  etiqueta: string;
  // Oculta visualmente la etiqueta (sigue disponible para lectores de pantalla).
  ocultarEtiqueta?: boolean;
  opciones: OpcionSegmento<T>[];
  valor: T;
  onCambiar: (valor: T) => void;
  anchoCompleto?: boolean;
  deshabilitado?: boolean;
}

// Grupo de opciones excluyentes (radiogroup) que se recorre con las flechas del teclado.
export function ControlSegmentado<T extends string>({
  etiqueta,
  ocultarEtiqueta = false,
  opciones,
  valor,
  onCambiar,
  anchoCompleto = false,
  deshabilitado = false,
}: ControlSegmentadoProps<T>) {
  const idEtiqueta = useId();
  const botones = useRef<Array<HTMLButtonElement | null>>([]);

  function alPresionar(evento: KeyboardEvent<HTMLDivElement>) {
    const actual = opciones.findIndex((opcion) => opcion.valor === valor);
    let siguiente: number | null = null;
    if (evento.key === 'ArrowRight' || evento.key === 'ArrowDown') siguiente = (actual + 1) % opciones.length;
    if (evento.key === 'ArrowLeft' || evento.key === 'ArrowUp')
      siguiente = (actual - 1 + opciones.length) % opciones.length;
    if (evento.key === 'Home') siguiente = 0;
    if (evento.key === 'End') siguiente = opciones.length - 1;
    const opcion = siguiente === null ? undefined : opciones[siguiente];
    if (siguiente === null || !opcion) return;
    evento.preventDefault();
    onCambiar(opcion.valor);
    botones.current[siguiente]?.focus();
  }

  return (
    <div className={cn('flex flex-col gap-1.5', anchoCompleto && 'w-full')}>
      <span id={idEtiqueta} className={cn('text-sm font-medium text-texto', ocultarEtiqueta && 'sr-only')}>
        {etiqueta}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={idEtiqueta}
        onKeyDown={alPresionar}
        className={cn(
          'inline-flex h-11 items-stretch gap-1 rounded-control border border-borde bg-fondo p-1',
          anchoCompleto && 'flex w-full',
        )}
      >
        {opciones.map((opcion, indice) => {
          const seleccionada = opcion.valor === valor;
          return (
            <button
              key={opcion.valor}
              ref={(nodo) => {
                botones.current[indice] = nodo;
              }}
              type="button"
              role="radio"
              aria-checked={seleccionada}
              tabIndex={seleccionada ? 0 : -1}
              disabled={deshabilitado}
              onClick={() => onCambiar(opcion.valor)}
              className={cn(
                'flex-1 rounded-[7px] px-3 text-sm whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-55',
                seleccionada
                  ? 'bg-superficie font-semibold text-marca-700 shadow-suave ring-1 ring-borde'
                  : 'text-texto-suave hover:text-marca-700',
              )}
            >
              {opcion.etiqueta}
            </button>
          );
        })}
      </div>
    </div>
  );
}
