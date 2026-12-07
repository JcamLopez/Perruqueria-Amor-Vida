import { Check, Plus } from 'lucide-react';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { Button } from '../../components/ui/Button';
import { useOrdenesPorCobrar } from '../../hooks/useVentas';
import { extraerMensajeError } from '../../services/api';
import { cn } from '../../utils/cn';
import { formatearFechaHora } from '../../utils/fechas';
import { formatearCOP } from '../../utils/moneda';
import { resumenItems } from '../ordenes/textosOrden';

interface OrdenesPorCobrarProps {
  propietarioId: number;
  agregadas: number[];
  onAlternar: (ordenId: number) => void;
}

export function OrdenesPorCobrar({ propietarioId, agregadas, onAlternar }: OrdenesPorCobrarProps) {
  const consulta = useOrdenesPorCobrar(propietarioId);
  const ordenes = consulta.data ?? [];

  return (
    <EstadoConsulta
      cargando={consulta.isPending}
      error={consulta.isError ? extraerMensajeError(consulta.error) : null}
      vacio={ordenes.length === 0}
      textoCargando="Cargando órdenes"
      mensajeVacio="No tiene órdenes finalizadas pendientes de cobro."
      onReintentar={() => void consulta.refetch()}
    >
      <ul className="flex flex-col gap-2">
        {ordenes.map((orden) => {
          const agregada = agregadas.includes(orden.id);
          return (
            <li
              key={orden.id}
              className={cn(
                'flex flex-col gap-3 rounded-control border border-borde p-3 sm:flex-row sm:items-center',
                agregada && 'border-marca-700 bg-marca-50/50',
              )}
            >
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-semibold text-texto">
                  {orden.mascota.nombre} · <span className="tabular-nums">{formatearCOP(orden.total)}</span>
                </span>
                <span className="text-sm text-texto">{resumenItems(orden)}</span>
                <span className="text-xs text-texto-suave">
                  Orden N.º {orden.id} · {formatearFechaHora(orden.fechaAtencion)}
                </span>
              </div>
              <Button
                tamano="sm"
                variante={agregada ? 'fantasma' : 'secundario'}
                aria-label={`${agregada ? 'Quitar' : 'Agregar'} la orden N.º ${orden.id} de ${orden.mascota.nombre}`}
                icono={agregada ? <Check aria-hidden className="size-4" /> : <Plus aria-hidden className="size-4" />}
                onClick={() => onAlternar(orden.id)}
              >
                {agregada ? 'Quitar' : 'Agregar'}
              </Button>
            </li>
          );
        })}
      </ul>
    </EstadoConsulta>
  );
}
