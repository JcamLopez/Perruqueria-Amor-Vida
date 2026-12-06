import { ChevronRight } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { Paginacion } from '../../components/Paginacion';
import { Card } from '../../components/ui/Card';
import { ETIQUETAS_METODO_PAGO } from '../../config/ventas';
import { PERMISOS } from '../../config/permisos';
import { usePermiso } from '../../hooks/usePermiso';
import { useComprasPropietario } from '../../hooks/useVentas';
import { extraerMensajeError } from '../../services/api';
import type { Venta } from '../../types/ventas.types';
import { cn } from '../../utils/cn';
import { formatearFechaHora } from '../../utils/fechas';
import { formatearCOP } from '../../utils/moneda';
import { numeroVenta, resumenItemsVenta } from './textosVenta';

function Compra({ venta, enlazar }: { venta: Venta; enlazar: boolean }) {
  const contenido = (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-semibold text-texto">{formatearFechaHora(venta.fechaVenta)}</span>
        <span className="text-sm text-texto">{resumenItemsVenta(venta)}</span>
        <span className="text-sm text-texto-suave tabular-nums">
          <span className="font-semibold text-texto">{formatearCOP(venta.total)}</span> ·{' '}
          {ETIQUETAS_METODO_PAGO[venta.metodoPago]} · {numeroVenta(venta.id)}
        </span>
      </span>
      {enlazar && <ChevronRight aria-hidden className="size-5 shrink-0 text-texto-suave" />}
    </>
  );
  const clases = 'flex items-center gap-3 px-5 py-3.5';
  return enlazar ? (
    <Link to={`/panel/ventas/${venta.id}`} className={cn(clases, 'hover:bg-marca-50/50')}>
      {contenido}
    </Link>
  ) : (
    <div className={clases}>{contenido}</div>
  );
}

// Compras y pagos del propietario (RF-10).
export function ComprasPropietario({ propietarioId }: { propietarioId: number }) {
  const idTitulo = useId();
  const [pagina, setPagina] = useState(1);
  const enlazar = usePermiso(PERMISOS.ventasRegistrar);
  const consulta = useComprasPropietario(propietarioId, pagina);
  const datos = consulta.data;

  return (
    <section aria-labelledby={idTitulo} className="mt-6 flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id={idTitulo} className="text-base font-bold text-texto">
          Compras y pagos
        </h2>
        {datos && datos.total > 0 && (
          <p className="text-sm text-texto-suave tabular-nums">
            {datos.resumen.compras === 1 ? '1 compra' : `${datos.resumen.compras} compras`}, con{' '}
            {formatearCOP(datos.resumen.totalPagado)} pagados en total.{' '}
            {enlazar && (
              <Link to={`/panel/ventas?propietario=${propietarioId}`} className="text-marca-700 hover:underline">
                Ver en Ventas
              </Link>
            )}
          </p>
        )}
      </div>
      <EstadoConsulta
        cargando={consulta.isPending}
        error={consulta.isError ? extraerMensajeError(consulta.error) : null}
        vacio={(datos?.total ?? 0) === 0}
        textoCargando="Cargando compras"
        mensajeVacio="Todavía no hay compras ni pagos registrados."
        onReintentar={() => void consulta.refetch()}
      >
        {datos && (
          <div>
            <Card className="overflow-hidden">
              <ul className="divide-y divide-borde">
                {datos.datos.map((venta) => (
                  <li key={venta.id}>
                    <Compra venta={venta} enlazar={enlazar} />
                  </li>
                ))}
              </ul>
            </Card>
            <Paginacion
              pagina={datos.pagina}
              porPagina={datos.porPagina}
              total={datos.total}
              actualizando={consulta.isPlaceholderData}
              onCambiarPagina={setPagina}
              sustantivo={{ singular: 'compra', plural: 'compras' }}
            />
          </div>
        )}
      </EstadoConsulta>
    </section>
  );
}
