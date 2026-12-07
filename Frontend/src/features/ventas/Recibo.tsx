import { Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { ETIQUETAS_METODO_PAGO, ETIQUETAS_TIPO_VENTA } from '../../config/ventas';
import { PERMISOS } from '../../config/permisos';
import { usePermiso } from '../../hooks/usePermiso';
import type { Venta } from '../../types/ventas.types';
import { formatearFechaHora } from '../../utils/fechas';
import { formatearCOP } from '../../utils/moneda';
import { AlertaPremios } from '../fidelizacion/AlertaPremios';
import { ResumenTotales } from '../ordenes/ResumenTotales';
import { nombreCliente, numeroVenta } from './textosVenta';

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col">
      <dt className="text-xs text-texto-suave">{etiqueta}</dt>
      <dd className="text-texto">{children}</dd>
    </div>
  );
}

export function Recibo({ venta }: { venta: Venta }) {
  const verOrdenes = usePermiso(PERMISOS.ordenesGestionar);
  const verPropietarios = usePermiso(PERMISOS.propietariosGestionar);
  const { propietario } = venta;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 print:max-w-none">
      {propietario && <AlertaPremios propietarioId={propietario.id} contexto="recibo" />}
      <Card className="mx-auto flex w-full max-w-2xl flex-col gap-5 p-5 sm:p-8 print:max-w-none print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-col gap-2">
          <p className="font-marca text-lg font-bold text-marca-700">Perruquería Amor y Vida</p>
          <h1 className="text-xl font-bold text-texto tabular-nums">Recibo {numeroVenta(venta.id)}</h1>
          <div aria-hidden className="costura w-full" />
        </header>

        <dl className="grid gap-3 sm:grid-cols-2 print:grid-cols-2">
          <Dato etiqueta="Cliente">
            {propietario && verPropietarios ? (
              <Link to={`/panel/propietarios/${propietario.id}`} className="font-semibold text-marca-700 hover:underline">
                {propietario.nombreCompleto}
              </Link>
            ) : (
              <span className="font-semibold">{nombreCliente(venta)}</span>
            )}
            {propietario && <span className="block text-sm text-texto-suave">Documento {propietario.documento}</span>}
          </Dato>
          <Dato etiqueta="Fecha y hora">{formatearFechaHora(venta.fechaVenta)}</Dato>
          <Dato etiqueta="Método de pago">{ETIQUETAS_METODO_PAGO[venta.metodoPago]}</Dato>
          <Dato etiqueta="Registrada por">{venta.registradaPor.nombreCompleto}</Dato>
        </dl>

        <section aria-label="Detalle de la venta">
          <ul className="divide-y divide-borde border-y border-borde">
            {venta.items.map((item) => (
              <li key={item.id} className="flex flex-col gap-0.5 py-3 break-inside-avoid">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold text-texto">{item.descripcion}</p>
                  <p className="shrink-0 font-semibold text-texto tabular-nums">{formatearCOP(item.total)}</p>
                </div>
                <p className="text-sm text-texto-suave tabular-nums">
                  {ETIQUETAS_TIPO_VENTA[item.tipo]} · {item.cantidad} × {formatearCOP(item.precioUnitario)}
                  {item.mascota && ` · ${item.mascota.nombre}`}
                </p>
                {item.incluye.length > 0 && (
                  <p className="text-xs text-texto-suave">Incluye: {item.incluye.map((s) => s.nombre).join(', ')}</p>
                )}
                {item.promocionDescripcion && (
                  <p className="text-sm text-exito tabular-nums">
                    {item.promocionDescripcion}: − {formatearCOP(item.descuento)}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>

        <ResumenTotales subtotal={venta.subtotal} descuentoTotal={venta.descuentoTotal} total={venta.total} />

        {venta.notas && (
          <p className="text-sm whitespace-pre-line text-texto">
            <span className="font-semibold">Notas: </span>
            {venta.notas}
          </p>
        )}

        {verOrdenes && venta.ordenIds.length > 0 && (
          <p className="flex flex-wrap gap-x-3 text-sm print:hidden">
            <span className="text-texto-suave">Órdenes cobradas:</span>
            {venta.ordenIds.map((id) => (
              <Link key={id} to={`/panel/ordenes/${id}`} className="font-medium text-marca-700 hover:underline">
                N.º {id}
              </Link>
            ))}
          </p>
        )}

        <p className="text-center text-xs text-texto-suave">Comprobante interno. No es una factura electrónica.</p>
      </Card>
    </div>
  );
}
