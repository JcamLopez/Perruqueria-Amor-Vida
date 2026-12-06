import { ChevronDown } from 'lucide-react';
import { useId, type Ref, type SelectHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import { CampoMensajes, claseControl, claseControlError } from './Input';

export interface OpcionSelect {
  valor: string | number;
  etiqueta: string;
  deshabilitada?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  etiqueta: string;
  opciones: OpcionSelect[];
  placeholder?: string;
  error?: string;
  ayuda?: string;
  ref?: Ref<HTMLSelectElement>;
}

export function Select({
  etiqueta,
  opciones,
  placeholder,
  error,
  ayuda,
  className,
  id,
  ref,
  ...resto
}: SelectProps) {
  const idGenerado = useId();
  const idCampo = id ?? idGenerado;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className="text-sm font-medium text-texto">
        {etiqueta}
      </label>
      <div className="relative">
        <select
          ref={ref}
          id={idCampo}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || ayuda ? `${idCampo}-mensaje` : undefined}
          className={cn(claseControl, 'appearance-none pr-10', error && claseControlError, className)}
          {...resto}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {opciones.map((opcion) => (
            <option key={opcion.valor} value={opcion.valor} disabled={opcion.deshabilitada}>
              {opcion.etiqueta}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-texto-suave"
        />
      </div>
      <CampoMensajes id={idCampo} error={error} ayuda={ayuda} />
    </div>
  );
}
