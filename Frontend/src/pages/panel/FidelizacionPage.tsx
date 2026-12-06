import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { CampoBusqueda } from '../../components/CampoBusqueda';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Paginacion } from '../../components/Paginacion';
import { Button } from '../../components/ui/Button';
import { ControlSegmentado } from '../../components/ui/ControlSegmentado';
import { Select } from '../../components/ui/Select';
import {
  OPCIONES_ALCANCE_FIDELIZACION,
  OPCIONES_ESTADO_CAMPANA,
  OPCIONES_PERIODICIDAD,
  OPCIONES_TIPO_META,
} from '../../config/fidelizacion';
import { PERMISOS } from '../../config/permisos';
import { CambiarEstadoCampanaDialog } from '../../features/fidelizacion/CambiarEstadoCampanaDialog';
import { CampanaFormModal } from '../../features/fidelizacion/CampanaFormModal';
import { CampanasTabla } from '../../features/fidelizacion/CampanasTabla';
import { PestanasFidelizacion } from '../../features/fidelizacion/PestanasFidelizacion';
import { useCampanas } from '../../hooks/useFidelizacion';
import { useBusquedaUrl, useParametrosUrl } from '../../hooks/useParametrosUrl';
import { usePermiso } from '../../hooks/usePermiso';
import { extraerMensajeError } from '../../services/api';
import type {
  AlcanceFidelizacion,
  Campana,
  FiltrosCampanas,
  Periodicidad,
  TipoMeta,
} from '../../types/fidelizacion.types';

const POR_PAGINA = 20;

type FiltroVisibilidad = 'todos' | 'publicos' | 'privados';

const OPCIONES_VISIBILIDAD: Array<{ valor: FiltroVisibilidad; etiqueta: string }> = [
  { valor: 'todos', etiqueta: 'Todas' },
  { valor: 'publicos', etiqueta: 'Públicas' },
  { valor: 'privados', etiqueta: 'Privadas' },
];

const valorDe = <T extends string>(opciones: Array<{ valor: string }>, texto: string): T | undefined =>
  opciones.find((opcion) => opcion.valor === texto)?.valor as T | undefined;

export function FidelizacionPage() {
  const gestiona = usePermiso(PERMISOS.fidelizacionGestionar);
  const url = useParametrosUrl();
  const q = url.texto('q');
  const estado = valorDe<NonNullable<FiltrosCampanas['estado']>>(OPCIONES_ESTADO_CAMPANA, url.texto('estado'));
  const tipoMeta = valorDe<TipoMeta>(OPCIONES_TIPO_META, url.texto('meta'));
  const periodicidad = valorDe<Periodicidad>(OPCIONES_PERIODICIDAD, url.texto('periodo'));
  const alcance = valorDe<AlcanceFidelizacion>(OPCIONES_ALCANCE_FIDELIZACION, url.texto('alcance'));
  const visiblePublico = url.booleano('publico');
  const pagina = url.entero('pagina', 1) ?? 1;
  const [busqueda, setBusqueda] = useBusquedaUrl(q, url.actualizar);
  const [formulario, setFormulario] = useState<{ campana: Campana | null } | null>(null);
  const [cambiandoEstado, setCambiandoEstado] = useState<Campana | null>(null);

  const campanas = useCampanas(
    { busqueda: q || undefined, estado, tipoMeta, periodicidad, alcance, visiblePublico, pagina, porPagina: POR_PAGINA },
    gestiona,
  );

  // Quien solo entrega premios no administra campañas: va directo al progreso de clientes.
  if (!gestiona) return <Navigate to="/panel/fidelizacion/progreso" replace />;

  const visibilidad: FiltroVisibilidad = visiblePublico === undefined ? 'todos' : visiblePublico ? 'publicos' : 'privados';
  const hayFiltros = q !== '' || !!estado || !!tipoMeta || !!periodicidad || !!alcance || visiblePublico !== undefined;
  const datos = campanas.data;

  return (
    <>
      <MetaPrivada titulo="Fidelización" />
      <EncabezadoPagina
        titulo="Fidelización"
        descripcion="Campañas con metas por monto o por compras. Pausa una campaña en lugar de borrarla para conservar su historial."
        accion={
          <Button
            icono={<Plus aria-hidden className="size-4" />}
            onClick={() => setFormulario({ campana: null })}
            className="w-full sm:w-auto"
          >
            Nueva campaña
          </Button>
        }
      />
      <PestanasFidelizacion />

      <div className="mb-4 flex flex-col gap-3">
        <CampoBusqueda
          etiqueta="Buscar campañas"
          placeholder="Buscar por título, descripción o recompensa"
          valor={busqueda}
          onCambiar={setBusqueda}
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            etiqueta="Estado"
            placeholder="Todos los estados"
            opciones={OPCIONES_ESTADO_CAMPANA}
            value={estado ?? ''}
            onChange={(evento) => url.actualizar({ estado: evento.target.value })}
          />
          <Select
            etiqueta="Tipo de meta"
            placeholder="Todos los tipos"
            opciones={OPCIONES_TIPO_META}
            value={tipoMeta ?? ''}
            onChange={(evento) => url.actualizar({ meta: evento.target.value })}
          />
          <Select
            etiqueta="Periodicidad"
            placeholder="Todas"
            opciones={OPCIONES_PERIODICIDAD}
            value={periodicidad ?? ''}
            onChange={(evento) => url.actualizar({ periodo: evento.target.value })}
          />
          <Select
            etiqueta="Qué se cuenta"
            placeholder="Todo"
            opciones={OPCIONES_ALCANCE_FIDELIZACION}
            value={alcance ?? ''}
            onChange={(evento) => url.actualizar({ alcance: evento.target.value })}
          />
        </div>
        <ControlSegmentado
          etiqueta="Página pública"
          opciones={OPCIONES_VISIBILIDAD}
          valor={visibilidad}
          onCambiar={(valor) =>
            url.actualizar({ publico: valor === 'publicos' ? 'true' : valor === 'privados' ? 'false' : undefined })
          }
        />
      </div>

      <EstadoConsulta
        cargando={campanas.isPending}
        error={campanas.isError ? extraerMensajeError(campanas.error) : null}
        vacio={(datos?.total ?? 0) === 0}
        textoCargando="Cargando campañas"
        mensajeVacio={
          hayFiltros ? (
            <div className="flex flex-col items-start gap-3">
              <p>No hay campañas con estos filtros.</p>
              <Button
                variante="secundario"
                tamano="sm"
                onClick={() => {
                  setBusqueda('');
                  url.actualizar({
                    q: undefined,
                    estado: undefined,
                    meta: undefined,
                    periodo: undefined,
                    alcance: undefined,
                    publico: undefined,
                  });
                }}
              >
                Quitar filtros
              </Button>
            </div>
          ) : (
            'Aún no hay campañas. Crea la primera para premiar a tus clientes frecuentes.'
          )
        }
        onReintentar={() => void campanas.refetch()}
      >
        {datos && (
          <>
            <CampanasTabla
              campanas={datos.datos}
              onEditar={(campana) => setFormulario({ campana })}
              onCambiarEstado={setCambiandoEstado}
            />
            <Paginacion
              pagina={datos.pagina}
              porPagina={datos.porPagina}
              total={datos.total}
              actualizando={campanas.isPlaceholderData}
              onCambiarPagina={(nueva) => url.actualizar({ pagina: nueva })}
              sustantivo={{ singular: 'campaña', plural: 'campañas' }}
            />
          </>
        )}
      </EstadoConsulta>

      <CampanaFormModal
        abierto={formulario !== null}
        campana={formulario?.campana ?? null}
        onCerrar={() => setFormulario(null)}
      />
      <CambiarEstadoCampanaDialog campana={cambiandoEstado} onCerrar={() => setCambiandoEstado(null)} />
    </>
  );
}
