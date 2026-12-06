import { cn } from '../../utils/cn';

interface BarraProgresoProps {
  porcentaje: number;
  etiqueta: string;
  completa?: boolean;
}

// Barra de avance. El morado de marca indica progreso; el verde, meta alcanzada.
export function BarraProgreso({ porcentaje, etiqueta, completa = false }: BarraProgresoProps) {
  return (
    <div
      role="progressbar"
      aria-label={etiqueta}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={porcentaje}
      className="h-2.5 w-full overflow-hidden rounded-full bg-marca-50"
    >
      <div
        className={cn('h-full rounded-full transition-[width]', completa ? 'bg-exito' : 'bg-marca-700')}
        style={{ width: `${porcentaje}%` }}
      />
    </div>
  );
}
