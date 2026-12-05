import { Plus } from 'lucide-react';
import { useState } from 'react';
import { CampoBusqueda } from '../../components/CampoBusqueda';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Paginacion } from '../../components/Paginacion';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ControlSegmentado } from '../../components/ui/ControlSegmentado';
import { Select } from '../../components/ui/Select';
import { PERMISOS } from '../../config/permisos';
import { ServicioFormModal } from '../../features/servicios/ServicioFormModal';
import { ServiciosTabla } from '../../features/servicios/ServiciosTabla';
import { useBusquedaUrl, useParametrosUrl } from '../../hooks/useParametrosUrl';
import { usePermiso } from '../../hooks/usePermiso';
import { useCambiarEstadoServicio, useServicios } from '../../hooks/useServicios';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';
import type { DireccionOrden, OrdenServicios, Servicio } from '../../types/servicios.types';

const POR_PAGINA = 20;

type FiltroEstado = 'todos' | 'activos' | 'inactivos';
type FiltroVisibilidad = 'todos' | 'publicos' | 'privados';
type OpcionOrden = 'nombre-asc' | 'nombre-desc' | 'precio-asc' | 'precio-desc';

const OPCIONES_ESTADO: Array<{ valor: FiltroEstado; etiqueta: string }> = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'activos', etiqueta: 'Activos' },
  { valor: 'inactivos', etiqueta: 'Inactivos' },
];

const OPCIONES_VISIBILIDAD: Array<{ valor: FiltroVisibilidad; etiqueta: string }> = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'publicos', etiqueta: 'Públicos' },
  { valor: 'privados', etiqueta: 'Privados' },
];

const OPCIONES_ORDEN: Array<{ valor: OpcionOrden; etiqueta: string }> = [
  { valor: 'nombre-asc', etiqueta: 'Nombre (A–Z)' },
  { valor: 'nombre-desc', etiqueta: 'Nombre (Z–A)' },
  { valor: 'precio-asc', etiqueta: 'Precio: menor a mayor' },
  { valor: 'precio-desc', etiqueta: 'Precio: mayor a menor' },
];

function leerOrden(valor: string): { orden: OrdenServicios; direccion: DireccionOrden; opcion: OpcionOrden } {
  const opcion = OPCIONES_ORDEN.find((item) => item.valor === valor)?.valor ?? 'nombre-asc';
  const [orden, direccion] = opcion.split('-') as [OrdenServicios, DireccionOrden];
  return { orden, direccion, opcion };
}

function aBooleano<T extends string>(valor: T, si: T, no: T): string | undefined {
  return valor === si ? 'true' : valor === no ? 'false' : undefined;
}

export function ServiciosPage() {
  const toast = useToast();
  const puedeGestionar = usePermiso(PERMISOS.serviciosGestionar);
  const url = useParametrosUrl();
  const q = url.texto('q');
  const activo = url.booleano('activo');
  const visiblePublico = url.booleano('publico');
  const { orden, direccion, opcion: opcionOrden } = leerOrden(url.texto('orden'));
  const pagina = url.entero('pagina', 1) ?? 1;
  const [busqueda, setBusqueda] = useBusquedaUrl(q, url.actualizar);

  const servicios = useServicios({
    busqueda: q || undefined,
    activo,
    visiblePublico,
    orden,
    direccion,
    pagina,
    porPagina: POR_PAGINA,
  });
  const cambiarEstado = useCambiarEstadoServicio();

  const [formulario, setFormulario] = useState<{ servicio: Servicio | null } | null>(null);
  const [cambiandoEstado, setCambiandoEstado] = useState<Servicio | null>(null);

  const estado: FiltroEstado = activo === undefined ? 'todos' : activo ? 'activos' : 'inactivos';
  const visibilidad: FiltroVisibilidad =
    visiblePublico === undefined ? 'todos' : visiblePublico ? 'publicos' : 'privados';
  const hayFiltros = q !== '' || activo !== undefined || visiblePublico !== undefined;
  const datos = servicios.data;

  async function confirmarCambioEstado() {
    if (!cambiandoEstado) return;
    const activar = !cambiandoEstado.activo;
    try {
      const resultado = await cambiarEstado.mutateAsync({ id: cambiandoEstado.id, activo: activar });
      toast.exito(activar ? `${resultado.nombre} está activo de nuevo` : `${resultado.nombre} quedó inactivo`);
      setCambiandoEstado(null);
    } catch (error: unknown) {
      toast.error(extraerMensajeError(error));
    }
  }

  return (
    <>
      <MetaPrivada titulo="Servicios" />
      <EncabezadoPagina
        titulo="Servicios"
        descripcion="Catálogo de servicios con su precio. Desactiva un servicio en lugar de borrarlo para conservar el historial de órdenes."
        accion={
          puedeGestionar ? (
            <Button
              icono={<Plus aria-hidden className="size-4" />}
              onClick={() => setFormulario({ servicio: null })}
              className="w-full sm:w-auto"
            >
              Nuevo servicio
            </Button>
          ) : undefined
        }
      />

      <div className="mb-4 flex flex-col gap-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <CampoBusqueda
            etiqueta="Buscar servicios"
            placeholder="Buscar por nombre o descripción"
            valor={busqueda}
            onCambiar={setBusqueda}
            className="md:flex-1"
          />
          <div className="md:w-60">
            <Select
              etiqueta="Ordenar por"
              opciones={OPCIONES_ORDEN}
              value={opcionOrden}
              onChange={(evento) =>
                url.actualizar({ orden: evento.target.value === 'nombre-asc' ? undefined : evento.target.value })
              }
            />
          </div>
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
        cargando={servicios.isPending}
        error={servicios.isError ? extraerMensajeError(servicios.error) : null}
        vacio={(datos?.total ?? 0) === 0}
        textoCargando="Cargando servicios"
        mensajeVacio={
          hayFiltros ? (
            <div className="flex flex-col items-start gap-3">
              <p>{q ? `Ningún servicio coincide con «${q}».` : 'No hay servicios con estos filtros.'}</p>
              <Button
                variante="secundario"
                tamano="sm"
                onClick={() => {
                  setBusqueda('');
                  url.actualizar({ q: undefined, activo: undefined, publico: undefined });
                }}
              >
                Quitar filtros
              </Button>
            </div>
          ) : puedeGestionar ? (
            'Aún no hay servicios. Crea el primero para armar el catálogo.'
          ) : (
            'Aún no hay servicios en el catálogo.'
          )
        }
        onReintentar={() => void servicios.refetch()}
      >
        {datos && (
          <>
            <ServiciosTabla
              servicios={datos.datos}
              onEditar={puedeGestionar ? (servicio) => setFormulario({ servicio }) : undefined}
              onCambiarEstado={puedeGestionar ? setCambiandoEstado : undefined}
            />
            <Paginacion
              pagina={datos.pagina}
              porPagina={datos.porPagina}
              total={datos.total}
              actualizando={servicios.isPlaceholderData}
              onCambiarPagina={(nueva) => url.actualizar({ pagina: nueva })}
              sustantivo={{ singular: 'servicio', plural: 'servicios' }}
            />
          </>
        )}
      </EstadoConsulta>

      {puedeGestionar && (
        <>
          <ServicioFormModal
            abierto={formulario !== null}
            servicio={formulario?.servicio ?? null}
            onCerrar={() => setFormulario(null)}
          />

          <ConfirmDialog
            abierto={cambiandoEstado !== null}
            titulo={
              cambiandoEstado?.activo
                ? `¿Desactivar ${cambiandoEstado.nombre}?`
                : `¿Activar ${cambiandoEstado?.nombre ?? ''}?`
            }
            textoConfirmar={cambiandoEstado?.activo ? 'Desactivar servicio' : 'Activar servicio'}
            variante={cambiandoEstado?.activo ? 'peligro' : 'primario'}
            cargando={cambiarEstado.isPending}
            onConfirmar={() => void confirmarCambioEstado()}
            onCancelar={() => setCambiandoEstado(null)}
          >
            {cambiandoEstado?.activo ? (
              <p>
                No se podrá usar en nuevas órdenes ni paquetes y dejará de mostrarse en la página pública. Su historial
                se conserva y puedes reactivarlo cuando quieras.
              </p>
            ) : (
              <p>Volverá a estar disponible para nuevas órdenes y paquetes.</p>
            )}
          </ConfirmDialog>
        </>
      )}
    </>
  );
}
