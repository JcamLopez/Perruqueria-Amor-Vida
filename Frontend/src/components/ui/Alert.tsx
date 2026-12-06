import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

type Tono = 'error' | 'exito' | 'info';

const ESTILOS: Record<Tono, { clase: string; icono: ReactNode }> = {
  error: {
    clase: 'border-peligro/25 bg-peligro-50 text-red-800',
    icono: <CircleAlert aria-hidden className="mt-0.5 size-4.5 shrink-0 text-peligro" />,
  },
  exito: {
    clase: 'border-exito/20 bg-exito-50 text-green-900',
    icono: <CircleCheck aria-hidden className="mt-0.5 size-4.5 shrink-0 text-exito" />,
  },
  info: {
    clase: 'border-acento-200 bg-acento-50 text-marca-800',
    icono: <Info aria-hidden className="mt-0.5 size-4.5 shrink-0 text-marca-700" />,
  },
};

interface AlertProps {
  tono?: Tono;
  titulo?: string;
  children: ReactNode;
  className?: string;
}

export function Alert({ tono = 'info', titulo, children, className }: AlertProps) {
  const estilo = ESTILOS[tono];
  return (
    <div
      role={tono === 'error' ? 'alert' : 'status'}
      className={cn('flex gap-2.5 rounded-control border px-3.5 py-3 text-sm', estilo.clase, className)}
    >
      {estilo.icono}
      <div className="flex flex-col gap-0.5">
        {titulo && <p className="font-semibold">{titulo}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}
