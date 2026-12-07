import { Gift, Tag } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import type { CampanaPublica, PromocionPublica } from '../../types/publico.types';
import { formatearFechaCalendario } from '../../utils/fechas';
import { textoMeta, textoVigenciaCampana } from '../fidelizacion/textosFidelizacion';
import { Seccion } from './Seccion';
import { beneficioPromocion } from './textosPublicos';

interface OfertasPublicasProps {
  promociones: PromocionPublica[];
  campanas: CampanaPublica[];
}

export function OfertasPublicas({ promociones, campanas }: OfertasPublicasProps) {
  if (promociones.length === 0 && campanas.length === 0) return null;
  return (
    <Seccion id="promociones" titulo="Promociones y premios" descripcion="Aprovecha lo que está vigente hoy.">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {promociones.map((promocion) => (
          <Card key={`promocion-${promocion.id}`} className="flex min-w-0 flex-col gap-2 p-4">
            <p className="flex items-center gap-2">
              <Tag aria-hidden className="size-4 text-marca-700" />
              <Badge tono="acento">{beneficioPromocion(promocion)}</Badge>
            </p>
            <h3 className="text-base font-bold text-texto">{promocion.nombre}</h3>
            {promocion.descripcion && <p className="text-sm text-texto-suave">{promocion.descripcion}</p>}
            <p className="text-sm text-texto">
              {promocion.itemNombre ? `Aplica a: ${promocion.itemNombre}` : 'Aplica a todo el negocio'}
            </p>
            {promocion.fechaFin && (
              <p className="mt-auto text-xs text-texto-suave">Hasta el {formatearFechaCalendario(promocion.fechaFin)}</p>
            )}
          </Card>
        ))}
        {campanas.map((campana) => (
          <Card key={`campana-${campana.id}`} className="flex min-w-0 flex-col gap-2 p-4">
            <p className="flex items-center gap-2">
              <Gift aria-hidden className="size-4 text-marca-700" />
              <Badge tono="marca">Programa de premios</Badge>
            </p>
            <h3 className="text-base font-bold text-texto">{campana.titulo}</h3>
            <p className="text-sm text-texto-suave">{campana.descripcion}</p>
            <p className="text-sm text-texto">
              {textoMeta(campana)} y recibe: <span className="font-semibold">{campana.recompensa}</span>
            </p>
            <p className="mt-auto text-xs text-texto-suave">{textoVigenciaCampana(campana)}</p>
          </Card>
        ))}
      </div>
    </Seccion>
  );
}
