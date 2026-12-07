import { ChevronRight } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { Paginacion } from '../../components/Paginacion';
import { Card } from '../../components/ui/Card';
import { PERMISOS } from '../../config/permisos';
import { useHistorialOrdenes } from '../../hooks/useOrdenes';
import { usePermiso } from '../../hooks/usePermiso';
import { extraerMensajeError } from '../../services/api';
import type { Orden, OrigenHistorial } from '../../types/ordenes.types';
import { cn } from '../../utils/cn';
import { formatearFechaHora } from '../../utils/fechas';
import { formatearCOP } from '../../utils/moneda';
import { AccionCobro } from './AccionCobro';
import { BadgeCobro, BadgeEstadoOrden } from './BadgesOrden';
import { resumenItems } from './textosOrden';

function Atencion({ orden, mostrarMascota, enlazar }: { orden: Orden; mostrarMascota: boolean; enlazar: boolean }) {
  const contenido = (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-texto">{formatearFechaHora(orden.fechaAtencion)}</span>
          <BadgeEstadoOrden estado={orden.estado} />
          <BadgeCobro orden={orden} />
        </span>
        <span className="text-sm text-texto">
          {mostrarMascota && <span className="font-medium">{orden.mascota.nombre}: </span>}
          {resumenItems(orden)}
        </span>
        <span
          className={cn(
            'text-sm tabular-nums',
            orden.estado === 'CANCELADO' ? 'text-texto-suave line-through' : 'font-semibold text-texto',
          )}
        >
          {formatearCOP(orden.total)}
        </span>
      </span>
      {enlazar && <ChevronRight aria-hidden className="size-5 shrink-0 text-texto-suave" />}
    </>
  );
  const clases = 'flex items-center gap-3 px-5 py-3.5';
  return enlazar ? (
    <Link to={`/panel/ordenes/${orden.id}`} className={cn(clases, 'hover:bg-marca-50/50')}>
      {contenido}
    </Link>
  ) : (
    <div className={clases}>{contenido}</div>
  );
}

// Historial cronológico (RF-10), de lo más reciente a lo más antiguo.
export function HistorialOrdenes({ origen, id }: { origen: OrigenHistorial; id: number }) {
  const idTitulo = useId();
  const [pagina, setPagina] = useState(1);
  const enlazar = usePermiso(PERMISOS.ordenesGestionar);
  const consulta = useHistorialOrdenes(origen, id, pagina);
  const datos = consulta.data;
  const finalizadas = datos?.resumen.finalizadas ?? 0;

  return (
    <section aria-labelledby={idTitulo} className="mt-6 flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id={idTitulo} className="text-base font-bold text-texto">
          Historial de atenciones
        </h2>
        {datos && datos.total > 0 && (
          <p className="text-sm text-texto-suave tabular-nums">
            {finalizadas === 1 ? '1 atención finalizada' : `${finalizadas} atenciones finalizadas`}, por un valor de{' '}
            {formatearCOP(datos.resumen.valorFinalizadas)}.
          </p>
        )}
      </div>
      <EstadoConsulta
        cargando={consulta.isPending}
        error={consulta.isError ? extraerMensajeError(consulta.error) : null}
        vacio={(datos?.total ?? 0) === 0}
        textoCargando="Cargando historial"
        mensajeVacio="Todavía no hay órdenes de servicio registradas."
        onReintentar={() => void consulta.refetch()}
      >
        {datos && (
          <div>
            <Card className="overflow-hidden">
              <ul className="divide-y divide-borde">
                {datos.datos.map((orden) => (
                  <li key={orden.id}>
                    <Atencion orden={orden} mostrarMascota={origen === 'propietarios'} enlazar={enlazar} />
                    <AccionCobro orden={orden} className="mx-3 mb-2" />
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
              sustantivo={{ singular: 'orden', plural: 'órdenes' }}
            />
          </div>
        )}
      </EstadoConsulta>
    </section>
  );
}
