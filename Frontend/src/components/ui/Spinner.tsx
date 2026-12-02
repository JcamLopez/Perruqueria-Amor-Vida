import { Heart } from 'lucide-react';
import { cn } from '../../utils/cn';

interface SpinnerProps {
  etiqueta?: string;
  className?: string;
  tamano?: 'sm' | 'md' | 'lg';
}

const TAMANOS = { sm: 'size-4', md: 'size-6', lg: 'size-9' } as const;

// Indicador de carga: el corazón-nariz del logo con un latido suave.
export function Spinner({ etiqueta = 'Cargando', className, tamano = 'md' }: SpinnerProps) {
  return (
    <span role="status" className={cn('inline-flex items-center gap-2 text-acento-500', className)}>
      <Heart aria-hidden className={cn('animate-latido fill-current', TAMANOS[tamano])} />
      <span className="sr-only">{etiqueta}</span>
    </span>
  );
}

export function CargandoPantalla({ etiqueta = 'Cargando' }: { etiqueta?: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-fondo">
      <Spinner tamano="lg" etiqueta={etiqueta} />
      <p className="text-texto-suave">{etiqueta}…</p>
    </div>
  );
}
