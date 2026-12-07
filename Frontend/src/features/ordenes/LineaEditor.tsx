import { Minus, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { CANTIDAD_MAXIMA, ETIQUETAS_TIPO_ITEM } from '../../config/ordenes';
import type { CatalogoOrden, LineaCotizada, TipoItemOrden } from '../../types/ordenes.types';
import { formatearCOP } from '../../utils/moneda';
import { promocionesPara, type ItemConocido } from '../../utils/ordenes';
import { resumenBeneficio } from './textosOrden';

interface LineaEditorProps {
  tipo: TipoItemOrden;
  itemId: number;
  item: ItemConocido;
  cantidad: number;
  promocionId: number | null;
  promociones: CatalogoOrden['promociones'];
  // Promoción que la orden ya tenía en esta línea, aunque hoy no esté disponible.
  promocionRegistrada: { id: number; descripcion: string } | null;
  cotizada: LineaCotizada | undefined;
  onCantidad: (cantidad: number) => void;
  onPromocion: (promocionId: number | null) => void;
  onQuitar: () => void;
  deshabilitado?: boolean;
}

export function LineaEditor(props: LineaEditorProps) {
  const { tipo, itemId, item, cantidad, promocionId, cotizada, promocionRegistrada, deshabilitado } = props;
  const aplicables = promocionesPara(props.promociones, tipo, itemId);
  const opciones = aplicables.map((p) => ({ valor: p.id, etiqueta: `${p.nombre} (${resumenBeneficio(p)})` }));
  if (promocionId !== null && !aplicables.some((p) => p.id === promocionId)) {
    opciones.push({
      valor: promocionId,
      etiqueta:
        promocionRegistrada?.id === promocionId
          ? `${promocionRegistrada.descripcion} · registrada`
          : 'Promoción no disponible en esta fecha',
    });
  }
  const es2x1 = aplicables.find((p) => p.id === promocionId)?.tipoDescuento === 'DOS_POR_UNO';

  return (
    <li className="flex flex-col gap-3 rounded-control border border-borde p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="font-semibold text-texto">{item.nombre}</p>
          <p className="text-sm text-texto-suave">
            {ETIQUETAS_TIPO_ITEM[tipo]} · <span className="tabular-nums">{formatearCOP(item.precio)}</span> c/u
          </p>
          {item.servicios.length > 0 && (
            <p className="text-xs text-texto-suave">Incluye: {item.servicios.map((s) => s.nombre).join(', ')}</p>
          )}
        </div>
        <Button
          variante="fantasma"
          tamano="sm"
          icono={<Trash2 aria-hidden className="size-4" />}
          aria-label={`Quitar ${item.nombre}`}
          disabled={deshabilitado}
          onClick={props.onQuitar}
        >
          Quitar
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-start">
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-texto">Cantidad</span>
          <div className="flex items-center gap-2">
            <Button
              variante="secundario"
              icono={<Minus aria-hidden className="size-4" />}
              aria-label={`Disminuir cantidad de ${item.nombre}`}
              disabled={deshabilitado || cantidad <= 1}
              onClick={() => props.onCantidad(cantidad - 1)}
            />
            <span aria-live="polite" className="w-8 text-center font-semibold tabular-nums">
              {cantidad}
            </span>
            <Button
              variante="secundario"
              icono={<Plus aria-hidden className="size-4" />}
              aria-label={`Aumentar cantidad de ${item.nombre}`}
              disabled={deshabilitado || cantidad >= CANTIDAD_MAXIMA}
              onClick={() => props.onCantidad(cantidad + 1)}
            />
          </div>
        </div>
        <Select
          etiqueta="Promoción"
          placeholder="Sin promoción"
          opciones={opciones}
          value={promocionId ?? ''}
          disabled={deshabilitado}
          ayuda={es2x1 && cantidad < 2 ? 'El 2x1 descuenta a partir de 2 unidades.' : undefined}
          onChange={(evento) => props.onPromocion(evento.target.value === '' ? null : Number(evento.target.value))}
        />
      </div>
      {cotizada && (
        <p className="flex flex-wrap justify-end gap-x-3 text-sm tabular-nums">
          {cotizada.descuento > 0 && <span className="text-exito">Descuento {formatearCOP(cotizada.descuento)}</span>}
          <span className="font-semibold text-texto">{formatearCOP(cotizada.total)}</span>
        </p>
      )}
    </li>
  );
}
