import { Gift } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import type { ProgresoCampana } from '../../types/fidelizacion.types';
import { BadgeProgreso } from './BadgesFidelizacion';
import { BarraProgreso } from './BarraProgreso';
import { textoAvance, textoFaltante, textoPeriodoProgreso } from './textosFidelizacion';

interface TarjetaProgresoProps {
  progreso: ProgresoCampana;
  // Solo quien tiene permiso de entregar premios ve el botón.
  onRedimir?: (progreso: ProgresoCampana) => void;
}

export function TarjetaProgreso({ progreso, onRedimir }: TarjetaProgresoProps) {
  const { campana } = progreso;
  const alcanzada = progreso.estado === 'META_ALCANZADA';

  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="text-base font-bold text-texto">{campana.titulo}</h3>
          <p className="flex items-center gap-1.5 text-sm text-texto-suave">
            <Gift aria-hidden className="size-4 shrink-0 text-marca-700" />
            {campana.recompensa}
          </p>
        </div>
        <BadgeProgreso estado={progreso.estado} />
      </div>
      <BarraProgreso
        porcentaje={progreso.porcentaje}
        etiqueta={`Avance en ${campana.titulo}`}
        completa={alcanzada || progreso.estado === 'REDIMIDO'}
      />
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm tabular-nums">
        <span className="font-semibold text-texto">{textoAvance(progreso)}</span>
        <span className="text-texto-suave">
          {alcanzada
            ? progreso.premiosPendientes > 1
              ? `${progreso.premiosPendientes} premios por entregar`
              : 'Premio por entregar'
            : progreso.estado === 'REDIMIDO'
              ? 'Ya se entregó en este periodo'
              : textoFaltante(progreso)}
        </span>
      </div>
      <p className="text-xs text-texto-suave">{textoPeriodoProgreso(progreso)}</p>
      {alcanzada && onRedimir && (
        <Button
          tamano="sm"
          icono={<Gift aria-hidden className="size-4" />}
          className="self-start"
          onClick={() => onRedimir(progreso)}
        >
          Registrar entrega
        </Button>
      )}
    </Card>
  );
}
