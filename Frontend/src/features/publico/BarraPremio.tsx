import { useEffect, useState } from 'react';
import { cn } from '../../utils/cn';

interface BarraPremioProps {
  porcentaje: number;
  etiqueta: string;
  completa: boolean;
}

// Barra de avance gruesa que se llena con una transición suave al aparecer.
export function BarraPremio({ porcentaje, etiqueta, completa }: BarraPremioProps) {
  const valor = Math.max(0, Math.min(100, Math.round(porcentaje)));
  const [ancho, setAncho] = useState(0);
  useEffect(() => {
    const cuadro = requestAnimationFrame(() => setAncho(valor));
    return () => cancelAnimationFrame(cuadro);
  }, [valor]);

  return (
    <div className="flex items-center gap-3">
      <div
        role="progressbar"
        aria-label={etiqueta}
        aria-valuenow={valor}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-3.5 flex-1 overflow-hidden rounded-full bg-marca-50"
      >
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-700 ease-out',
            completa ? 'bg-exito' : 'bg-marca-700',
          )}
          style={{ width: `${ancho}%` }}
        />
      </div>
      <span className="w-12 shrink-0 text-right whitespace-nowrap text-sm font-bold text-texto tabular-nums">{valor} %</span>
    </div>
  );
}
