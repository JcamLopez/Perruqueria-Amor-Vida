import { CalendarCheck, CalendarClock, CalendarX } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { ESTADOS_VIGENCIA } from '../../config/promociones';
import type { EstadoVigencia } from '../../types/promociones.types';

const APARIENCIA = {
  VIGENTE: { tono: 'exito', Icono: CalendarCheck },
  PROGRAMADA: { tono: 'marca', Icono: CalendarClock },
  VENCIDA: { tono: 'neutro', Icono: CalendarX },
} as const;

// Estado según las fechas, calculado por el Backend. Es independiente de Activo/Inactivo.
export function BadgeVigencia({ estado }: { estado: EstadoVigencia }) {
  const { tono, Icono } = APARIENCIA[estado];
  return (
    <Badge tono={tono} icono={<Icono aria-hidden className="size-3.5" />}>
      {ESTADOS_VIGENCIA[estado]}
    </Badge>
  );
}
