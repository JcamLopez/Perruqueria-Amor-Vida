import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { Spinner } from './Spinner';

type Variante = 'primario' | 'secundario' | 'fantasma' | 'peligro';
type Tamano = 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamano?: Tamano;
  cargando?: boolean;
  icono?: ReactNode;
  anchoCompleto?: boolean;
}

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-marca-700 text-white hover:bg-marca-800 active:bg-marca-800',
  secundario: 'border border-borde bg-superficie text-marca-700 hover:border-marca-100 hover:bg-marca-50',
  fantasma: 'text-marca-700 hover:bg-marca-50',
  peligro: 'bg-peligro text-white hover:bg-red-700',
};

const TAMANOS: Record<Tamano, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-sm',
};

// Clases de botón reutilizables para enlaces (<Link>) que deben verse como botón.
export function clasesBoton(variante: Variante = 'primario', tamano: Tamano = 'md', className?: string): string {
  return cn(
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition-colors',
    'disabled:cursor-not-allowed disabled:opacity-55',
    VARIANTES[variante],
    TAMANOS[tamano],
    className,
  );
}

export function Button({
  variante = 'primario',
  tamano = 'md',
  cargando = false,
  icono,
  anchoCompleto = false,
  className,
  children,
  disabled,
  type = 'button',
  ...resto
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      className={clasesBoton(variante, tamano, cn(anchoCompleto && 'w-full', className))}
      {...resto}
    >
      {cargando ? <Spinner tamano="sm" className="text-current" /> : icono}
      {children}
    </button>
  );
}
