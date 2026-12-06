import { CalendarClock, CalendarX, PackageX, TrendingDown } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import type { Producto } from '../../types/inventario.types';

// El rojo queda para lo crítico (sin stock, vencido); los avisos usan el tono de acento.
export function BadgesStock({ producto }: { producto: Pick<Producto, 'alertas'> }) {
  const { sinStock, stockBajo } = producto.alertas;
  if (sinStock) {
    return (
      <Badge tono="peligro" className="font-semibold" icono={<PackageX aria-hidden className="size-3.5" />}>
        Sin stock
      </Badge>
    );
  }
  if (stockBajo) {
    return (
      <Badge tono="acento" className="font-semibold" icono={<TrendingDown aria-hidden className="size-3.5" />}>
        Stock bajo
      </Badge>
    );
  }
  return null;
}

export function BadgesVencimiento({ producto }: { producto: Pick<Producto, 'alertas'> }) {
  if (producto.alertas.vencido) {
    return (
      <Badge tono="peligro" className="font-semibold" icono={<CalendarX aria-hidden className="size-3.5" />}>
        Vencido
      </Badge>
    );
  }
  if (producto.alertas.proximoAVencer) {
    return (
      <Badge tono="acento" className="font-semibold" icono={<CalendarClock aria-hidden className="size-3.5" />}>
        Próximo a vencer
      </Badge>
    );
  }
  return null;
}
