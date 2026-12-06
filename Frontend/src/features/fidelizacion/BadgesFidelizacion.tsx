import { Badge } from '../../components/ui/Badge';
import { ETIQUETAS_ESTADO_CAMPANA } from '../../config/fidelizacion';
import type { EstadoCampana, EstadoProgreso } from '../../types/fidelizacion.types';

const TONOS = { ACTIVA: 'exito', PAUSADA: 'neutro', PROGRAMADA: 'marca', FINALIZADA: 'neutro' } as const;

export function BadgeEstadoCampana({ estado }: { estado: EstadoCampana }) {
  return <Badge tono={TONOS[estado]}>{ETIQUETAS_ESTADO_CAMPANA[estado]}</Badge>;
}

const PROGRESO = {
  EN_PROGRESO: { tono: 'neutro', texto: 'En progreso' },
  META_ALCANZADA: { tono: 'exito', texto: 'Meta alcanzada' },
  REDIMIDO: { tono: 'marca', texto: 'Premio entregado' },
} as const;

export function BadgeProgreso({ estado }: { estado: EstadoProgreso }) {
  const { tono, texto } = PROGRESO[estado];
  return <Badge tono={tono}>{texto}</Badge>;
}
