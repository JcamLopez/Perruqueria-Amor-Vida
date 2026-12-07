import { ChevronRight } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { FotoPrivada } from '../../components/FotoPrivada';
import { Paginacion } from '../../components/Paginacion';
import { Card } from '../../components/ui/Card';
import { VisorFoto } from '../../components/VisorFoto';
import { ETIQUETAS_TIPO_ITEM } from '../../config/ordenes';
import { PERMISOS } from '../../config/permisos';
import { useHistorialOrdenes } from '../../hooks/useOrdenes';
import { usePermiso } from '../../hooks/usePermiso';
import { extraerMensajeError } from '../../services/api';
import type { Orden } from '../../types/ordenes.types';
import { cn } from '../../utils/cn';
import { formatearFechaHora } from '../../utils/fechas';
import { formatearCOP } from '../../utils/moneda';
import { AccionCobro } from '../ordenes/AccionCobro';
import { BadgeCobro, BadgeEstadoOrden } from '../ordenes/BadgesOrden';

interface VisitaProps {
  orden: Orden;
  nombreMascota: string;
  enlazar: boolean;
  onVerFoto: (orden: Orden) => void;
}

function Visita({ orden, nombreMascota, enlazar, onVerFoto }: VisitaProps) {
  const cancelada = orden.estado === 'CANCELADO';
  return (
    <Card className="flex min-w-0 flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <time dateTime={orden.fechaAtencion} className="font-semibold text-texto">
          {formatearFechaHora(orden.fechaAtencion)}
        </time>
        <BadgeEstadoOrden estado={orden.estado} />
        <BadgeCobro orden={orden} />
      </div>

      <div className="flex gap-4">
        <ul className="flex min-w-0 flex-1 flex-col gap-1.5">
          {orden.items.map((item) => (
            <li key={item.id} className="text-sm">
              <span className="font-medium text-texto">
                {item.cantidad > 1 ? `${item.cantidad} × ` : ''}
                {item.descripcion}
              </span>
              <span className="text-texto-suave"> · {ETIQUETAS_TIPO_ITEM[item.tipo]}</span>
              {item.incluye.length > 0 && (
                <span className="block text-xs text-texto-suave">
                  Incluye: {item.incluye.map((servicio) => servicio.nombre).join(', ')}
                </span>
              )}
            </li>
          ))}
        </ul>
        {orden.fotoUrl && (
          <button
            type="button"
            onClick={() => onVerFoto(orden)}
            className="shrink-0 self-start rounded-control focus-visible:ring-2 focus-visible:ring-acento"
            aria-label={`Ampliar la foto de la visita del ${formatearFechaHora(orden.fechaAtencion)}`}
          >
            <FotoPrivada
              url={orden.fotoUrl}
              alt={`Foto de ${nombreMascota} en la visita`}
              className="size-20 rounded-control border border-borde sm:size-24"
            />
          </button>
        )}
      </div>

      {orden.observaciones && (
        <p className="rounded-control bg-fondo px-3 py-2 text-sm whitespace-pre-line text-texto">
          <span className="font-semibold">Observaciones: </span>
          {orden.observaciones}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-borde pt-3">
        <span className={cn('tabular-nums', cancelada ? 'text-texto-suave line-through' : 'font-bold text-texto')}>
          Total {formatearCOP(orden.total)}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <AccionCobro orden={orden} />
          {enlazar && (
            <Link
              to={`/panel/ordenes/${orden.id}`}
              className="inline-flex items-center gap-1 text-sm font-semibold text-marca-700 hover:underline"
            >
              Ver orden
              <ChevronRight aria-hidden className="size-4" />
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}

// Línea de tiempo de visitas de la mascota (RF-10), de la más reciente a la más antigua.
export function LineaTiempoVisitas({ mascotaId, nombreMascota }: { mascotaId: number; nombreMascota: string }) {
  const idTitulo = useId();
  const [pagina, setPagina] = useState(1);
  const [fotoAbierta, setFotoAbierta] = useState<Orden | null>(null);
  const enlazar = usePermiso(PERMISOS.ordenesGestionar);
  const consulta = useHistorialOrdenes('mascotas', mascotaId, pagina);
  const datos = consulta.data;
  const finalizadas = datos?.resumen.finalizadas ?? 0;

  return (
    <section aria-labelledby={idTitulo} className="mt-8 flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id={idTitulo} className="text-lg font-bold text-texto">
          Historial de visitas y servicios
        </h2>
        {datos && datos.total > 0 && (
          <p className="text-sm text-texto-suave tabular-nums">
            {finalizadas === 1 ? '1 visita finalizada' : `${finalizadas} visitas finalizadas`}, por un valor de{' '}
            {formatearCOP(datos.resumen.valorFinalizadas)}.
          </p>
        )}
      </div>
      <EstadoConsulta
        cargando={consulta.isPending}
        error={consulta.isError ? extraerMensajeError(consulta.error) : null}
        vacio={(datos?.total ?? 0) === 0}
        textoCargando="Cargando historial"
        mensajeVacio="Todavía no hay visitas registradas para esta mascota."
        onReintentar={() => void consulta.refetch()}
      >
        {datos && (
          <div className="flex flex-col gap-3">
            <ol className="flex flex-col gap-4 border-l-2 border-borde pl-5 sm:pl-6">
              {datos.datos.map((orden) => (
                <li key={orden.id} className="relative">
                  <span
                    aria-hidden
                    className={cn(
                      'absolute top-5 -left-[1.6875rem] size-3 rounded-full border-2 border-superficie sm:-left-[1.9375rem]',
                      orden.estado === 'CANCELADO' ? 'bg-borde' : 'bg-marca-700',
                    )}
                  />
                  <Visita orden={orden} nombreMascota={nombreMascota} enlazar={enlazar} onVerFoto={setFotoAbierta} />
                </li>
              ))}
            </ol>
            <Paginacion
              pagina={datos.pagina}
              porPagina={datos.porPagina}
              total={datos.total}
              actualizando={consulta.isPlaceholderData}
              onCambiarPagina={setPagina}
              sustantivo={{ singular: 'visita', plural: 'visitas' }}
            />
          </div>
        )}
      </EstadoConsulta>

      <VisorFoto
        url={fotoAbierta?.fotoUrl ?? null}
        titulo={fotoAbierta ? `Visita del ${formatearFechaHora(fotoAbierta.fechaAtencion)}` : ''}
        alt={`Foto de ${nombreMascota} en la visita`}
        onCerrar={() => setFotoAbierta(null)}
      />
    </section>
  );
}
