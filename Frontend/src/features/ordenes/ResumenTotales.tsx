import type { TotalesOrden } from '../../types/ordenes.types';
import { formatearCOP } from '../../utils/moneda';

export function ResumenTotales({ subtotal, descuentoTotal, total }: TotalesOrden) {
  return (
    <dl className="flex flex-col gap-2 tabular-nums">
      <div className="flex justify-between gap-3 text-sm">
        <dt className="text-texto-suave">Subtotal</dt>
        <dd>{formatearCOP(subtotal)}</dd>
      </div>
      <div className="flex justify-between gap-3 text-sm">
        <dt className="text-texto-suave">Descuentos</dt>
        <dd className={descuentoTotal > 0 ? 'text-exito' : undefined}>
          {descuentoTotal > 0 ? `− ${formatearCOP(descuentoTotal)}` : formatearCOP(0)}
        </dd>
      </div>
      <div className="flex items-baseline justify-between gap-3 border-t border-dashed border-borde pt-2">
        <dt className="font-semibold text-texto">Total</dt>
        <dd className="font-marca text-xl font-bold text-marca-700">{formatearCOP(total)}</dd>
      </div>
    </dl>
  );
}
