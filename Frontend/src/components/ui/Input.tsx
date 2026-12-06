import { Eye, EyeOff } from 'lucide-react';
import { useId, useState, type InputHTMLAttributes, type Ref } from 'react';
import { cn } from '../../utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  etiqueta: string;
  error?: string;
  ayuda?: string;
  ref?: Ref<HTMLInputElement>;
}

export const claseControl =
  'h-11 w-full rounded-control border border-borde bg-superficie px-3 text-sm text-texto placeholder:text-texto-suave/70 ' +
  'transition-colors focus:border-marca-700 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-acento-500 ' +
  'disabled:cursor-not-allowed disabled:bg-fondo disabled:text-texto-suave';

export const claseControlError = 'border-peligro focus:border-peligro';

export function CampoMensajes({ id, error, ayuda }: { id: string; error?: string; ayuda?: string }) {
  if (error) {
    return (
      <p id={`${id}-mensaje`} className="text-xs text-peligro">
        {error}
      </p>
    );
  }
  if (ayuda) {
    return (
      <p id={`${id}-mensaje`} className="text-xs text-texto-suave">
        {ayuda}
      </p>
    );
  }
  return null;
}

export function Input({ etiqueta, error, ayuda, className, type = 'text', id, ref, ...resto }: InputProps) {
  const idGenerado = useId();
  const idCampo = id ?? idGenerado;
  const [visible, setVisible] = useState(false);
  const esPassword = type === 'password';

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className="text-sm font-medium text-texto">
        {etiqueta}
      </label>
      <div className="relative">
        <input
          ref={ref}
          id={idCampo}
          type={esPassword && visible ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || ayuda ? `${idCampo}-mensaje` : undefined}
          className={cn(claseControl, error && claseControlError, esPassword && 'pr-11', className)}
          {...resto}
        />
        {esPassword && (
          <button
            type="button"
            onClick={() => setVisible((actual) => !actual)}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-control text-texto-suave hover:text-marca-700"
            aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            {visible ? <EyeOff className="size-4.5" aria-hidden /> : <Eye className="size-4.5" aria-hidden />}
          </button>
        )}
      </div>
      <CampoMensajes id={idCampo} error={error} ayuda={ayuda} />
    </div>
  );
}
