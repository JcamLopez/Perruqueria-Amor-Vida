import { Plus } from 'lucide-react';
import { useState } from 'react';
import { CampoBusqueda } from '../../components/CampoBusqueda';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Paginacion } from '../../components/Paginacion';
import { Button } from '../../components/ui/Button';
import { ControlSegmentado } from '../../components/ui/ControlSegmentado';
import { Select } from '../../components/ui/Select';
import { PERMISOS } from '../../config/permisos';
import { TIPOS_DESCUENTO } from '../../config/promociones';
import { CambiarEstadoPromocionDialog } from '../../features/promociones/CambiarEstadoPromocionDialog';
import { PromocionesTabla } from '../../features/promociones/PromocionesTabla';
import { PromocionFormModal } from '../../features/promociones/PromocionFormModal';
import { useBusquedaUrl, useParametrosUrl } from '../../hooks/useParametrosUrl';
import { usePermiso } from '../../hooks/usePermiso';
import { usePromociones } from '../../hooks/usePromociones';
import { extraerMensajeError } from '../../services/api';
import type { FiltroVigencia, OrdenPromociones, Promocion, TipoDescuento } from '../../types/promociones.types';

const POR_PAGINA = 20;

type FiltroEstado = 'todos' | 'activos' | 'inactivos';
type FiltroVisibilidad = 'todos' | 'publicos' | 'privados';

const OPCIONES_ESTADO: Array<{ valor: FiltroEstado; etiqueta: string }> = [
  { valor: 'todos', etiqueta: 'Todas' },
  { valor: 'activos', etiqueta: 'Activas' },
  { valor: 'inactivos', etiqueta: 'Inactivas' },
];

const OPCIONES_VISIBILIDAD: Array<{ valor: FiltroVisibilidad; etiqueta: string }> = [
  { valor: 'todos', etiqueta: 'Todas' },
  { valor: 'publicos', etiqueta: 'Públicas' },
  { valor: 'privados', etiqueta: 'Privadas' },
];

const OPCIONES_TIPO = Object.entries(TIPOS_DESCUENTO).map(([valor, etiqueta]) => ({ valor, etiqueta }));

const OPCIONES_VIGENCIA: Array<{ valor: FiltroVigencia; etiqueta: string }> = [
  { valor: 'vigentes', etiqueta: 'Vigentes' },
  { valor: 'programadas', etiqueta: 'Programadas' },
  { valor: 'vencidas', etiqueta: 'Vencidas' },
];

const OPCIONES_ORDEN = [
  { valor: 'nombre-asc', etiqueta: 'Nombre (A–Z)', orden: 'nombre', direccion: 'asc' },
  { valor: 'fechaInicio-desc', etiqueta: 'Inicio más reciente', orden: 'fechaInicio', direccion: 'desc' },
  { valor: 'fechaFin-asc', etiqueta: 'Fecha de fin', orden: 'fechaFin', direccion: 'asc' },
] satisfies Array<{ valor: string; etiqueta: string; orden: OrdenPromociones; direccion: 'asc' | 'desc' }>;

function aBooleano<T extends string>(valor: T, si: T, no: T): string | undefined {
  return valor === si ? 'true' : valor === no ? 'false' : undefined;
}

export function PromocionesPage() {
  const puedeGestionar = usePermiso(PERMISOS.promocionesGestionar);
  const url = useParametrosUrl();
  const q = url.texto('q');
  const activo = url.booleano('activo');
  const visiblePublico = url.booleano('publico');
  const tipo = OPCIONES_TIPO.find((opcion) => opcion.valor === url.texto('tipo'))?.valor as TipoDescuento | undefined;
  const vigencia = OPCIONES_VIGENCIA.find((opcion) => opcion.valor === url.texto('vigencia'))?.valor;
  const orden = OPCIONES_ORDEN.find((opcion) => opcion.valor === url.texto('orden')) ?? OPCIONES_ORDEN[0]!;
  const pagina = url.entero('pagina', 1) ?? 1;
  const [busqueda, setBusqueda] = useBusquedaUrl(q, url.actualizar);

  const promociones = usePromociones({
    busqueda: q || undefined,
    activo,
    visiblePublico,
    tipo,
    vigencia,
    orden: orden.orden,
    direccion: orden.direccion,
    pagina,
    porPagina: POR_PAGINA,
  });

  const [formulario, setFormulario] = useState<{ promocion: Promocion | null } | null>(null);
  const [cambiandoEstado, setCambiandoEstado] = useState<Promocion | null>(null);

  const estado: FiltroEstado = activo === undefined ? 'todos' : activo ? 'activos' : 'inactivos';
  const visibilidad: FiltroVisibilidad =
    visiblePublico === undefined ? 'todos' : visiblePublico ? 'publicos' : 'privados';
  const hayFiltros = q !== '' || activo !== undefined || visiblePublico !== undefined || !!tipo || !!vigencia;
  const datos = promociones.data;

  return (
    <>
      <MetaPrivada titulo="Promociones" />
      <EncabezadoPagina
        titulo="Promociones"
        descripcion="Descuentos, precios especiales y 2x1. Desactiva una promoción en lugar de borrarla para conservar su historial."
        accion={
          puedeGestionar ? (
            <Button
              icono={<Plus aria-hidden className="size-4" />}
              onClick={() => setFormulario({ promocion: null })}
              className="w-full sm:w-auto"
            >
              Nueva promoción
            </Button>
          ) : undefined
        }
      />

      <div className="mb-4 flex flex-col gap-3">
        <CampoBusqueda
          etiqueta="Buscar promociones"
          placeholder="Buscar por nombre o descripción"
          valor={busqueda}
          onCambiar={setBusqueda}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <Select
            etiqueta="Tipo"
            placeholder="Todos los tipos"
            opciones={OPCIONES_TIPO}
            value={tipo ?? ''}
            onChange={(evento) => url.actualizar({ tipo: evento.target.value })}
          />
          <Select
            etiqueta="Vigencia"
            placeholder="Cualquier vigencia"
            opciones={OPCIONES_VIGENCIA}
            value={vigencia ?? ''}
            onChange={(evento) => url.actualizar({ vigencia: evento.target.value })}
          />
          <Select
            etiqueta="Ordenar por"
            opciones={OPCIONES_ORDEN}
            value={orden.valor}
            onChange={(evento) =>
              url.actualizar({ orden: evento.target.value === 'nombre-asc' ? undefined : evento.target.value })
            }
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <ControlSegmentado
            etiqueta="Estado"
            opciones={OPCIONES_ESTADO}
            valor={estado}
            onCambiar={(valor) => url.actualizar({ activo: aBooleano(valor, 'activos', 'inactivos') })}
          />
          <ControlSegmentado
            etiqueta="Página pública"
            opciones={OPCIONES_VISIBILIDAD}
            valor={visibilidad}
            onCambiar={(valor) => url.actualizar({ publico: aBooleano(valor, 'publicos', 'privados') })}
          />
        </div>
      </div>

      <EstadoConsulta
        cargando={promociones.isPending}
        error={promociones.isError ? extraerMensajeError(promociones.error) : null}
        vacio={(datos?.total ?? 0) === 0}
        textoCargando="Cargando promociones"
        mensajeVacio={
          hayFiltros ? (
            <div className="flex flex-col items-start gap-3">
              <p>{q ? `Ninguna promoción coincide con «${q}».` : 'No hay promociones con estos filtros.'}</p>
              <Button
                variante="secundario"
                tamano="sm"
                onClick={() => {
                  setBusqueda('');
                  url.actualizar({
                    q: undefined,
                    activo: undefined,
                    publico: undefined,
                    tipo: undefined,
                    vigencia: undefined,
                  });
                }}
              >
                Quitar filtros
              </Button>
            </div>
          ) : puedeGestionar ? (
            'Aún no hay promociones. Crea la primera para ofrecer un descuento o un 2x1.'
          ) : (
            'Aún no hay promociones.'
          )
        }
        onReintentar={() => void promociones.refetch()}
      >
        {datos && (
          <>
            <PromocionesTabla
              promociones={datos.datos}
              onEditar={puedeGestionar ? (promocion) => setFormulario({ promocion }) : undefined}
              onCambiarEstado={puedeGestionar ? setCambiandoEstado : undefined}
            />
            <Paginacion
              pagina={datos.pagina}
              porPagina={datos.porPagina}
              total={datos.total}
              actualizando={promociones.isPlaceholderData}
              onCambiarPagina={(nueva) => url.actualizar({ pagina: nueva })}
              sustantivo={{ singular: 'promoción', plural: 'promociones' }}
            />
          </>
        )}
      </EstadoConsulta>

      {puedeGestionar && (
        <>
          <PromocionFormModal
            abierto={formulario !== null}
            promocion={formulario?.promocion ?? null}
            onCerrar={() => setFormulario(null)}
          />
          <CambiarEstadoPromocionDialog
            promocion={cambiandoEstado}
            onCerrar={() => setCambiandoEstado(null)}
            onEditar={(promocion) => setFormulario({ promocion })}
          />
        </>
      )}
    </>
  );
}
