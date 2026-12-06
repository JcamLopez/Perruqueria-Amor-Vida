import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CampoBusqueda } from '../../components/CampoBusqueda';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Paginacion } from '../../components/Paginacion';
import { Button, clasesBoton } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { ETIQUETAS_ESTADO_ORDEN } from '../../config/ordenes';
import { CambiarEstadoOrdenDialog, type CambioEstado } from '../../features/ordenes/AccionesEstado';
import { OrdenesTabla } from '../../features/ordenes/OrdenesTabla';
import { useOrdenes } from '../../hooks/useOrdenes';
import { useBusquedaUrl, useParametrosUrl } from '../../hooks/useParametrosUrl';
import { extraerMensajeError } from '../../services/api';
import type { EstadoOrden } from '../../types/ordenes.types';

const POR_PAGINA = 20;

const OPCIONES_ESTADO = (Object.entries(ETIQUETAS_ESTADO_ORDEN) as Array<[EstadoOrden, string]>).map(
  ([valor, etiqueta]) => ({ valor, etiqueta }),
);

const OPCIONES_ORDEN = [
  { valor: 'desc', etiqueta: 'Más recientes primero' },
  { valor: 'asc', etiqueta: 'Más antiguas primero' },
];

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export function OrdenesPage() {
  const url = useParametrosUrl();
  const q = url.texto('q');
  const estado = OPCIONES_ESTADO.find((opcion) => opcion.valor === url.texto('estado'))?.valor;
  const desde = FECHA.test(url.texto('desde')) ? url.texto('desde') : '';
  const hasta = FECHA.test(url.texto('hasta')) ? url.texto('hasta') : '';
  const direccion = url.texto('direccion') === 'asc' ? 'asc' : 'desc';
  const pagina = url.entero('pagina', 1) ?? 1;
  const [busqueda, setBusqueda] = useBusquedaUrl(q, url.actualizar);
  const [cambio, setCambio] = useState<CambioEstado | null>(null);
  const rangoInvalido = desde !== '' && hasta !== '' && hasta < desde;

  const ordenes = useOrdenes({
    busqueda: q || undefined,
    estado,
    desde: desde || undefined,
    hasta: rangoInvalido ? undefined : hasta || undefined,
    direccion,
    pagina,
    porPagina: POR_PAGINA,
  });
  const datos = ordenes.data;
  const hayFiltros = q !== '' || !!estado || desde !== '' || hasta !== '';

  return (
    <>
      <MetaPrivada titulo="Órdenes de servicio" />
      <EncabezadoPagina
        titulo="Órdenes de servicio"
        descripcion="Atenciones registradas, su estado y su valor."
        accion={
          <Link to="/panel/ordenes/nueva" className={clasesBoton('primario', 'md', 'w-full sm:w-auto')}>
            <Plus aria-hidden className="size-4" />
            Nueva orden
          </Link>
        }
      />

      <div className="mb-4 flex flex-col gap-3">
        <CampoBusqueda
          etiqueta="Buscar órdenes"
          placeholder="Buscar por mascota, propietario o documento"
          valor={busqueda}
          onCambiar={setBusqueda}
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            etiqueta="Estado"
            placeholder="Todos los estados"
            opciones={OPCIONES_ESTADO}
            value={estado ?? ''}
            onChange={(evento) => url.actualizar({ estado: evento.target.value })}
          />
          <Input
            etiqueta="Desde"
            type="date"
            value={desde}
            onChange={(evento) => url.actualizar({ desde: evento.target.value })}
          />
          <Input
            etiqueta="Hasta"
            type="date"
            value={hasta}
            min={desde || undefined}
            error={rangoInvalido ? 'No puede ser anterior a «Desde»' : undefined}
            onChange={(evento) => url.actualizar({ hasta: evento.target.value })}
          />
          <Select
            etiqueta="Orden"
            opciones={OPCIONES_ORDEN}
            value={direccion}
            onChange={(evento) => url.actualizar({ direccion: evento.target.value === 'asc' ? 'asc' : undefined })}
          />
        </div>
      </div>

      <EstadoConsulta
        cargando={ordenes.isPending}
        error={ordenes.isError ? extraerMensajeError(ordenes.error) : null}
        vacio={(datos?.total ?? 0) === 0}
        textoCargando="Cargando órdenes"
        mensajeVacio={
          hayFiltros ? (
            <div className="flex flex-col items-start gap-3">
              <p>No hay órdenes con estos filtros.</p>
              <Button
                variante="secundario"
                tamano="sm"
                onClick={() => {
                  setBusqueda('');
                  url.actualizar({ q: undefined, estado: undefined, desde: undefined, hasta: undefined });
                }}
              >
                Quitar filtros
              </Button>
            </div>
          ) : (
            'Aún no hay órdenes. Registra la primera atención.'
          )
        }
        onReintentar={() => void ordenes.refetch()}
      >
        {datos && (
          <>
            <OrdenesTabla ordenes={datos.datos} onElegir={setCambio} />
            <Paginacion
              pagina={datos.pagina}
              porPagina={datos.porPagina}
              total={datos.total}
              actualizando={ordenes.isPlaceholderData}
              onCambiarPagina={(nueva) => url.actualizar({ pagina: nueva })}
              sustantivo={{ singular: 'orden', plural: 'órdenes' }}
            />
          </>
        )}
      </EstadoConsulta>

      <CambiarEstadoOrdenDialog cambio={cambio} onCerrar={() => setCambio(null)} />
    </>
  );
}
