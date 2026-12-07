import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import type { ItemRanking } from '../../types/dashboard.types';
import { formatearCOP } from '../../utils/moneda';

interface RankingListaProps {
  titulo: string;
  items: ItemRanking[];
  // "vez/veces" para servicios y "unidad/unidades" para productos.
  unidad: { singular: string; plural: string };
  vacio: string;
}

export function RankingLista({ titulo, items, unidad, vacio }: RankingListaProps) {
  return (
    <Card className="flex flex-col gap-3 p-4">
      <h2 className="text-base font-bold text-texto">{titulo}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-texto-suave">{vacio}</p>
      ) : (
        <ol className="flex flex-col divide-y divide-borde">
          {items.map((item, indice) => (
            <li key={`${item.tipo}-${item.id}`} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <span
                aria-hidden
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-marca-50 text-sm font-bold text-marca-700 tabular-nums"
              >
                {indice + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-texto">
                  {item.nombre}
                  {item.tipo === 'PAQUETE' && <Badge tono="marca">Paquete</Badge>}
                </span>
                <span className="text-xs text-texto-suave tabular-nums">
                  {item.cantidad} {item.cantidad === 1 ? unidad.singular : unidad.plural}
                </span>
              </div>
              <span className="shrink-0 text-sm font-semibold text-texto tabular-nums">{formatearCOP(item.ingresos)}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
