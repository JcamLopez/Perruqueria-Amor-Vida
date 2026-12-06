import { useId, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface SwitchProps {
  etiqueta: ReactNode;
  descripcion?: ReactNode;
  activado: boolean;
  onCambiar: (activado: boolean) => void;
  deshabilitado?: boolean;
  className?: string;
}

// Interruptor accesible (role="switch") para opciones de encendido/apagado.
export function Switch({ etiqueta, descripcion, activado, onCambiar, deshabilitado = false, className }: SwitchProps) {
  const idEtiqueta = useId();
  const idDescripcion = useId();

  return (
    <div className={cn('flex items-start justify-between gap-4 py-1.5', className)}>
      <div className="flex flex-col">
        <span id={idEtiqueta} className={cn('text-sm font-medium text-texto', deshabilitado && 'text-texto-suave')}>
          {etiqueta}
        </span>
        {descripcion && (
          <span id={idDescripcion} className="text-xs text-texto-suave">
            {descripcion}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={activado}
        aria-labelledby={idEtiqueta}
        aria-describedby={descripcion ? idDescripcion : undefined}
        disabled={deshabilitado}
        onClick={() => onCambiar(!activado)}
        className={cn(
          'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-[1.5px] transition-colors',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento-500',
          'disabled:cursor-not-allowed disabled:opacity-55',
          activado ? 'border-marca-700 bg-marca-700' : 'border-borde bg-fondo',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'inline-block size-5 rounded-full bg-superficie shadow-suave transition-transform',
            activado ? 'translate-x-5.5' : 'translate-x-0.5',
          )}
        />
      </button>
    </div>
  );
}
