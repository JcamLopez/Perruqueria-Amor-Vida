import { useId, type Ref, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import { CampoMensajes, claseControl, claseControlError } from './Input';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  etiqueta: string;
  error?: string;
  ayuda?: string;
  // Longitud actual del texto para mostrar el contador "120 / 2000" junto a maxLength.
  longitudActual?: number;
  ref?: Ref<HTMLTextAreaElement>;
}

export function Textarea({
  etiqueta,
  error,
  ayuda,
  longitudActual,
  maxLength,
  className,
  id,
  rows = 4,
  ref,
  ...resto
}: TextareaProps) {
  const idGenerado = useId();
  const idCampo = id ?? idGenerado;
  const mostrarContador = maxLength !== undefined && longitudActual !== undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className="text-sm font-medium text-texto">
        {etiqueta}
      </label>
      <textarea
        ref={ref}
        id={idCampo}
        rows={rows}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || ayuda ? `${idCampo}-mensaje` : undefined}
        className={cn(claseControl, 'h-auto min-h-24 resize-y py-2.5 leading-relaxed', error && claseControlError, className)}
        {...resto}
      />
      <div className="flex items-start justify-between gap-3">
        <CampoMensajes id={idCampo} error={error} ayuda={ayuda} />
        {mostrarContador && (
          <span className="ml-auto shrink-0 text-xs text-texto-suave" aria-hidden>
            {longitudActual} / {maxLength}
          </span>
        )}
      </div>
    </div>
  );
}
