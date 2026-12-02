import { Check, Minus } from 'lucide-react';
import { useEffect, useId, useRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  etiqueta: ReactNode;
  descripcion?: ReactNode;
  indeterminado?: boolean;
}

export function Checkbox({
  etiqueta,
  descripcion,
  indeterminado = false,
  className,
  id,
  disabled,
  ...resto
}: CheckboxProps) {
  const idGenerado = useId();
  const idCampo = id ?? idGenerado;
  const referencia = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (referencia.current) {
      referencia.current.indeterminate = indeterminado;
    }
  }, [indeterminado]);

  return (
    <label
      htmlFor={idCampo}
      className={cn(
        'group flex items-start gap-3 rounded-control py-1.5',
        disabled ? 'cursor-not-allowed' : 'cursor-pointer',
        className,
      )}
    >
      <span className="relative mt-0.5 flex size-5 shrink-0">
        <input
          ref={referencia}
          id={idCampo}
          type="checkbox"
          disabled={disabled}
          className={cn(
            'peer size-5 cursor-[inherit] appearance-none rounded-md border-[1.5px] border-borde bg-superficie transition-colors',
            'checked:border-marca-700 checked:bg-marca-700 indeterminate:border-marca-700 indeterminate:bg-marca-700',
            'group-hover:border-marca-700/50 disabled:opacity-60',
          )}
          {...resto}
        />
        <Check
          aria-hidden
          strokeWidth={3}
          className="pointer-events-none absolute inset-0.5 hidden size-4 text-white peer-checked:block"
        />
        <Minus
          aria-hidden
          strokeWidth={3}
          className="pointer-events-none absolute inset-0.5 hidden size-4 text-white peer-indeterminate:block"
        />
      </span>
      <span className="flex flex-col">
        <span className={cn('text-sm text-texto', disabled && 'text-texto-suave')}>{etiqueta}</span>
        {descripcion && <span className="text-xs text-texto-suave">{descripcion}</span>}
      </span>
    </label>
  );
}
