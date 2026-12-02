import { Cat, Dog, FileCheck2, FileClock, TriangleAlert } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { ETIQUETAS_ESPECIE } from '../../config/mascotas';
import type { Especie, EstadoConsentimiento } from '../../types/mascotas.types';
import { cn } from '../../utils/cn';

// Alerta crítica RF-03: rojo de peligro, con icono y texto (no depende solo del color).
export function BadgeBravo({ className }: { className?: string }) {
  return (
    <Badge tono="peligro" className={cn('font-semibold', className)} icono={<TriangleAlert aria-hidden className="size-3.5" />}>
      Bravo
    </Badge>
  );
}

export function BadgeConsentimiento({ consentimiento }: { consentimiento: EstadoConsentimiento }) {
  return consentimiento.tieneConsentimiento ? (
    <Badge tono="exito" icono={<FileCheck2 aria-hidden className="size-3.5" />}>
      Cargado
    </Badge>
  ) : (
    <Badge tono="neutro" icono={<FileClock aria-hidden className="size-3.5" />}>
      Pendiente
    </Badge>
  );
}

export function IconoEspecie({ especie, className }: { especie: Especie; className?: string }) {
  const Icono = especie === 'GATO' ? Cat : Dog;
  return <Icono role="img" aria-label={ETIQUETAS_ESPECIE[especie]} className={cn('size-4 shrink-0', className)} />;
}
