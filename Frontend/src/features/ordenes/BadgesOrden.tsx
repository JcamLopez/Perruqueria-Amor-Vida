import { FileWarning } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { estaAbierta, ETIQUETAS_ESTADO_ORDEN } from '../../config/ordenes';
import type { EstadoOrden, Orden } from '../../types/ordenes.types';
import { BadgeBravo } from '../mascotas/BadgesMascota';

const TONOS = { PENDIENTE: 'acento', EN_PROCESO: 'marca', FINALIZADO: 'exito', CANCELADO: 'neutro' } as const;

export function BadgeEstadoOrden({ estado }: { estado: EstadoOrden }) {
  return <Badge tono={TONOS[estado]}>{ETIQUETAS_ESTADO_ORDEN[estado]}</Badge>;
}

// El cobro solo tiene sentido en atenciones ya finalizadas.
export function BadgeCobro({ orden }: { orden: Orden }) {
  if (orden.cobrada) return <Badge tono="neutro">Cobrada</Badge>;
  if (orden.estado !== 'FINALIZADO') return null;
  return <Badge tono="acento">Por cobrar</Badge>;
}

export function BadgeSinConsentimiento() {
  return (
    <Badge tono="acento" icono={<FileWarning aria-hidden className="size-3.5" />}>
      Sin consentimiento
    </Badge>
  );
}

// Avisos que importan mientras la mascota está por atender o en atención.
export function AlertasOrden({ orden }: { orden: Orden }) {
  if (!estaAbierta(orden.estado)) return null;
  return (
    <>
      {orden.mascota.esBravo && <BadgeBravo />}
      {orden.faltaConsentimiento && <BadgeSinConsentimiento />}
    </>
  );
}
