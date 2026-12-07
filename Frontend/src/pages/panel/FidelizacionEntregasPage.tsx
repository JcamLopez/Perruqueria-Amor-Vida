import { X } from 'lucide-react';
import { useState } from 'react';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Paginacion } from '../../components/Paginacion';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { PERMISOS } from '../../config/permisos';
import { PestanasFidelizacion } from '../../features/fidelizacion/PestanasFidelizacion';
import { RedencionesTabla } from '../../features/fidelizacion/RedencionesTabla';
import { SelectorClienteFidelizacion } from '../../features/fidelizacion/SelectorClienteFidelizacion';
import { useCampanas, useRedenciones } from '../../hooks/useFidelizacion';
import { useParametrosUrl } from '../../hooks/useParametrosUrl';
import { usePermiso } from '../../hooks/usePermiso';
import { extraerMensajeError } from '../../services/api';
import type { PropietarioFidelizacion } from '../../types/fidelizacion.types';

const POR_PAGINA = 20;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export function FidelizacionEntregasPage() {
  const gestiona = usePermiso(PERMISOS.fidelizacionGestionar);
  const url = useParametrosUrl();
  const campanaId = url.entero('campana');
  const desde = FECHA.test(url.texto('desde')) ? url.texto('desde') : '';
  const hasta = FECHA.test(url.texto('hasta')) ? url.texto('hasta') : '';
  const pagina = url.entero('pagina', 1) ?? 1;
  const [cliente, setCliente] = useState<PropietarioFidelizacion | null>(null);
  const rangoInvalido = desde !== '' && hasta !== '' && hasta < desde;

  // La lista de campañas para filtrar solo la ve quien las administra.
  const campanas = useCampanas({ pagina: 1, porPagina: 100 }, gestiona);
  const redenciones = useRedenciones({
    campanaId,
    propietarioId: cliente?.id,
    desde: desde || undefined,
    hasta: rangoInvalido ? undefined : hasta || undefined,
    pagina,
    porPagina: POR_PAGINA,
  });
  const datos = redenciones.data;
  const hayFiltros = !!campanaId || cliente !== null || desde !== '' || hasta !== '';

  return (
    <>
      <MetaPrivada titulo="Premios entregados" />
      <EncabezadoPagina titulo="Premios entregados" descripcion="Historial de premios de fidelización entregados a los clientes." />
      <PestanasFidelizacion />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SelectorClienteFidelizacion
          seleccion={cliente}
          onSeleccionar={(nuevo) => {
            setCliente(nuevo);
            url.actualizar({});
          }}
        />
        {gestiona && (
          <Select
            etiqueta="Campaña"
            placeholder="Todas las campañas"
            opciones={(campanas.data?.datos ?? []).map((c) => ({ valor: c.id, etiqueta: c.titulo }))}
            value={campanaId ?? ''}
            onChange={(evento) => url.actualizar({ campana: evento.target.value })}
          />
        )}
        <Input etiqueta="Desde" type="date" value={desde} onChange={(e) => url.actualizar({ desde: e.target.value })} />
        <Input
          etiqueta="Hasta"
          type="date"
          value={hasta}
          min={desde || undefined}
          error={rangoInvalido ? 'No puede ser anterior a «Desde»' : undefined}
          onChange={(e) => url.actualizar({ hasta: e.target.value })}
        />
      </div>

      <EstadoConsulta
        cargando={redenciones.isPending}
        error={redenciones.isError ? extraerMensajeError(redenciones.error) : null}
        vacio={(datos?.total ?? 0) === 0}
        textoCargando="Cargando premios"
        mensajeVacio={
          hayFiltros ? (
            <div className="flex flex-col items-start gap-3">
              <p>No hay premios entregados con estos filtros.</p>
              <Button
                variante="secundario"
                tamano="sm"
                icono={<X aria-hidden className="size-4" />}
                onClick={() => {
                  setCliente(null);
                  url.actualizar({ campana: undefined, desde: undefined, hasta: undefined });
                }}
              >
                Quitar filtros
              </Button>
            </div>
          ) : (
            'Todavía no se ha entregado ningún premio.'
          )
        }
        onReintentar={() => void redenciones.refetch()}
      >
        {datos && (
          <>
            <RedencionesTabla redenciones={datos.datos} />
            <Paginacion
              pagina={datos.pagina}
              porPagina={datos.porPagina}
              total={datos.total}
              actualizando={redenciones.isPlaceholderData}
              onCambiarPagina={(nueva) => url.actualizar({ pagina: nueva })}
              sustantivo={{ singular: 'premio', plural: 'premios' }}
            />
          </>
        )}
      </EstadoConsulta>
    </>
  );
}
