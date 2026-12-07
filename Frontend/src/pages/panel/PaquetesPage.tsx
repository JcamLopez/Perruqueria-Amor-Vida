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
import { CambiarEstadoPaqueteDialog } from '../../features/paquetes/CambiarEstadoPaqueteDialog';
import { PaqueteFormModal } from '../../features/paquetes/PaqueteFormModal';
import { PaquetesTabla } from '../../features/paquetes/PaquetesTabla';
import { usePaquetes } from '../../hooks/usePaquetes';
import { useBusquedaUrl, useParametrosUrl } from '../../hooks/useParametrosUrl';
import { usePermiso } from '../../hooks/usePermiso';
import { extraerMensajeError } from '../../services/api';
import type { Paquete } from '../../types/paquetes.types';
import type { DireccionOrden, OrdenServicios } from '../../types/servicios.types';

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

export function PaquetesPage() {
  const puedeGestionar = usePermiso(PERMISOS.paquetesGestionar);
  const url = useParametrosUrl();
  const q = url.texto('q');
  const activo = url.booleano('activo');
  const visiblePublico = url.booleano('publico');
  const { orden, direccion, opcion: opcionOrden } = leerOrden(url.texto('orden'));
  const pagina = url.entero('pagina', 1) ?? 1;
  const [busqueda, setBusqueda] = useBusquedaUrl(q, url.actualizar);

  const paquetes = usePaquetes({
    busqueda: q || undefined,
    activo,
    visiblePublico,
    orden,
    direccion,
    pagina,
    porPagina: POR_PAGINA,
  });

  const [formulario, setFormulario] = useState<{ paquete: Paquete | null } | null>(null);
  const [cambiandoEstado, setCambiandoEstado] = useState<Paquete | null>(null);

  const estado: FiltroEstado = activo === undefined ? 'todos' : activo ? 'activos' : 'inactivos';
  const visibilidad: FiltroVisibilidad =
    visiblePublico === undefined ? 'todos' : visiblePublico ? 'publicos' : 'privados';
  const hayFiltros = q !== '' || activo !== undefined || visiblePublico !== undefined;
  const datos = paquetes.data;

  return (
    <>
      <MetaPrivada titulo="Paquetes" />
      <EncabezadoPagina
        titulo="Paquetes"
        descripcion="Combinaciones de servicios con precio especial. Desactiva un paquete en lugar de borrarlo para conservar su historial."
        accion={
          puedeGestionar ? (
            <Button
              icono={<Plus aria-hidden className="size-4" />}
              onClick={() => setFormulario({ paquete: null })}
              className="w-full sm:w-auto"
            >
              Nuevo paquete
            </Button>
          ) : undefined
        }
      />

      <div className="mb-4 flex flex-col gap-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <CampoBusqueda
            etiqueta="Buscar paquetes"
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
        cargando={paquetes.isPending}
        error={paquetes.isError ? extraerMensajeError(paquetes.error) : null}
        vacio={(datos?.total ?? 0) === 0}
        textoCargando="Cargando paquetes"
        mensajeVacio={
          hayFiltros ? (
            <div className="flex flex-col items-start gap-3">
              <p>{q ? `Ningún paquete coincide con «${q}».` : 'No hay paquetes con estos filtros.'}</p>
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
            'Aún no hay paquetes. Crea el primero combinando dos o más servicios.'
          ) : (
            'Aún no hay paquetes en el catálogo.'
          )
        }
        onReintentar={() => void paquetes.refetch()}
      >
        {datos && (
          <>
            <PaquetesTabla
              paquetes={datos.datos}
              onEditar={puedeGestionar ? (paquete) => setFormulario({ paquete }) : undefined}
              onCambiarEstado={puedeGestionar ? setCambiandoEstado : undefined}
            />
            <Paginacion
              pagina={datos.pagina}
              porPagina={datos.porPagina}
              total={datos.total}
              actualizando={paquetes.isPlaceholderData}
              onCambiarPagina={(nueva) => url.actualizar({ pagina: nueva })}
              sustantivo={{ singular: 'paquete', plural: 'paquetes' }}
            />
          </>
        )}
      </EstadoConsulta>

      {puedeGestionar && (
        <>
          <PaqueteFormModal
            abierto={formulario !== null}
            paquete={formulario?.paquete ?? null}
            onCerrar={() => setFormulario(null)}
          />
          <CambiarEstadoPaqueteDialog
            paquete={cambiandoEstado}
            onCerrar={() => setCambiandoEstado(null)}
            onEditar={(paquete) => setFormulario({ paquete })}
          />
        </>
      )}
    </>
  );
}
