import { Trash2 } from 'lucide-react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import type { LineaVentaCotizada, ProductoParaVenta } from '../../types/ventas.types';
import { formatearCOP } from '../../utils/moneda';
import { BadgesStock, BadgesVencimiento } from '../inventario/BadgesProducto';
import { textoPromocionProducto } from './textosVenta';

interface LineaProductoVentaProps {
  producto: ProductoParaVenta;
  // Línea calculada por el servidor, si ya hay vista previa.
  cotizada: LineaVentaCotizada | undefined;
  campoCantidad: UseFormRegisterReturn;
  campoPromocion: UseFormRegisterReturn;
  errorCantidad: string | undefined;
  onQuitar: () => void;
}

export function LineaProductoVenta({
  producto,
  cotizada,
  campoCantidad,
  campoPromocion,
  errorCantidad,
  onQuitar,
}: LineaProductoVentaProps) {
  return (
    <li className="flex flex-col gap-3 rounded-control border border-borde p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="font-semibold text-texto">{producto.nombre}</span>
          <span className="text-sm text-texto-suave tabular-nums">
            {formatearCOP(cotizada?.precioUnitario ?? producto.precioVenta)} c/u · Stock: {producto.stockActual}
          </span>
          <span className="flex flex-wrap gap-1.5 empty:hidden">
            <BadgesStock producto={producto} />
            <BadgesVencimiento producto={producto} />
          </span>
        </div>
        <Button
          tamano="sm"
          variante="fantasma"
          aria-label={`Quitar ${producto.nombre}`}
          icono={<Trash2 aria-hidden className="size-4" />}
          onClick={onQuitar}
        >
          Quitar
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
        <Input
          etiqueta="Cantidad"
          inputMode="numeric"
          autoComplete="off"
          className="tabular-nums"
          error={errorCantidad}
          {...campoCantidad}
        />
        <Select
          etiqueta="Promoción"
          opciones={[
            { valor: '', etiqueta: producto.promociones.length > 0 ? 'Sin promoción' : 'No hay promociones vigentes' },
            ...producto.promociones.map((p) => ({ valor: String(p.id), etiqueta: textoPromocionProducto(p) })),
          ]}
          disabled={producto.promociones.length === 0}
          {...campoPromocion}
        />
      </div>
      {cotizada && (
        <p className="flex flex-wrap justify-end gap-x-3 text-sm tabular-nums">
          {cotizada.descuento > 0 && <span className="text-exito">− {formatearCOP(cotizada.descuento)}</span>}
          <span className="font-semibold text-texto">{formatearCOP(cotizada.total)}</span>
        </p>
      )}
    </li>
  );
}
