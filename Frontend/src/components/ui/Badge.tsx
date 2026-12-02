import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

type Tono = 'neutro' | 'exito' | 'marca' | 'acento' | 'peligro';

const TONOS: Record<Tono, string> = {
  neutro: 'bg-fondo text-texto-suave ring-borde',
  exito: 'bg-exito-50 text-exito ring-exito/20',
  marca: 'bg-marca-50 text-marca-700 ring-marca-100',
  acento: 'bg-acento-50 text-marca-800 ring-acento-200',
  peligro: 'bg-peligro-50 text-peligro ring-peligro/25',
};

interface BadgeProps {
  tono?: Tono;
  icono?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Badge({ tono = 'neutro', icono, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
        TONOS[tono],
        className,
      )}
    >
      {icono}
      {children}
    </span>
  );
}

export function BadgeEstado({ activo }: { activo: boolean }) {
  return (
    <Badge tono={activo ? 'exito' : 'neutro'}>
      <span aria-hidden className={cn('size-1.5 rounded-full', activo ? 'bg-exito' : 'bg-texto-suave/60')} />
      {activo ? 'Activo' : 'Inactivo'}
    </Badge>
  );
}
