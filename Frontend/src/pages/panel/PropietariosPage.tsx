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
import { PropietarioFormModal } from '../../features/propietarios/PropietarioFormModal';
import { PropietariosTabla } from '../../features/propietarios/PropietariosTabla';
import { useBusquedaUrl, useParametrosUrl } from '../../hooks/useParametrosUrl';
import { useCambiarEstadoPropietario, usePropietarios } from '../../hooks/usePropietarios';
import {
  mensajeEstadoPropietarioCambiado,
  textoConfirmarEstadoPropietario,
} from '../../features/propietarios/textosEstadoPropietario';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';
import type { Propietario, PropietarioListado } from '../../types/propietarios.types';

const POR_PAGINA = 20;

type FiltroEstado = 'todos' | 'activos' | 'inactivos';

const OPCIONES_ESTADO: Array<{ valor: FiltroEstado; etiqueta: string }> = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'activos', etiqueta: 'Activos' },
  { valor: 'inactivos', etiqueta: 'Inactivos' },
];

export function PropietariosPage() {
  const toast = useToast();
  const url = useParametrosUrl();
  const q = url.texto('q');
  const activo = url.booleano('activo');
  const pagina = url.entero('pagina', 1) ?? 1;
  const [busqueda, setBusqueda] = useBusquedaUrl(q, url.actualizar);

  const propietarios = usePropietarios({ q: q || undefined, activo, pagina, porPagina: POR_PAGINA });
  const cambiarEstado = useCambiarEstadoPropietario();

  const [formulario, setFormulario] = useState<{ propietario: Propietario | null } | null>(null);
  const [cambiandoEstado, setCambiandoEstado] = useState<PropietarioListado | null>(null);

  const estado: FiltroEstado = activo === undefined ? 'todos' : activo ? 'activos' : 'inactivos';
  const hayFiltros = q !== '' || activo !== undefined;
  const datos = propietarios.data;

  async function confirmarCambioEstado() {
    if (!cambiandoEstado) return;
    const activar = !cambiandoEstado.activo;
    try {
      const resultado = await cambiarEstado.mutateAsync({ id: cambiandoEstado.id, activo: activar });
      toast.exito(mensajeEstadoPropietarioCambiado(resultado));
      setCambiandoEstado(null);
    } catch (error: unknown) {
      toast.error(extraerMensajeError(error));
    }
  }

  return (
    <>
      <MetaPrivada titulo="Propietarios" />
      <EncabezadoPagina
        titulo="Propietarios"
        descripcion="Clientes registrados por su documento. Desactiva un propietario en lugar de borrarlo para conservar su historial."
        accion={
          <Button
            icono={<Plus aria-hidden className="size-4" />}
            onClick={() => setFormulario({ propietario: null })}
            className="w-full sm:w-auto"
          >
            Agregar propietario
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end">
        <CampoBusqueda
          etiqueta="Buscar propietarios"
          placeholder="Buscar por documento o nombre"
          valor={busqueda}
          onCambiar={setBusqueda}
          className="md:flex-1"
        />
        <ControlSegmentado
          etiqueta="Estado"
          ocultarEtiqueta
          opciones={OPCIONES_ESTADO}
          valor={estado}
          onCambiar={(valor) =>
            url.actualizar({ activo: valor === 'todos' ? undefined : valor === 'activos' ? 'true' : 'false' })
          }
        />
      </div>

      <EstadoConsulta
        cargando={propietarios.isPending}
        error={propietarios.isError ? extraerMensajeError(propietarios.error) : null}
        vacio={(datos?.total ?? 0) === 0}
        textoCargando="Cargando propietarios"
        mensajeVacio={
          hayFiltros ? (
            <div className="flex flex-col items-start gap-3">
              <p>
                {q
                  ? `Ningún propietario coincide con «${q}». Revisa el documento o agrégalo como nuevo.`
                  : 'No hay propietarios con este estado.'}
              </p>
              <Button
                variante="secundario"
                tamano="sm"
                onClick={() => {
                  setBusqueda('');
                  url.actualizar({ q: undefined, activo: undefined });
                }}
              >
                Quitar filtros
              </Button>
            </div>
          ) : (
            'Aún no hay propietarios. Agrega el primero para empezar a registrar sus mascotas.'
          )
        }
        onReintentar={() => void propietarios.refetch()}
      >
        {datos && (
          <>
            <PropietariosTabla
              propietarios={datos.datos}
              onEditar={(propietario) => setFormulario({ propietario })}
              onCambiarEstado={setCambiandoEstado}
            />
            <Paginacion
              pagina={datos.pagina}
              porPagina={datos.porPagina}
              total={datos.total}
              actualizando={propietarios.isPlaceholderData}
              onCambiarPagina={(nueva) => url.actualizar({ pagina: nueva })}
              sustantivo={{ singular: 'propietario', plural: 'propietarios' }}
            />
          </>
        )}
      </EstadoConsulta>

      <PropietarioFormModal
        abierto={formulario !== null}
        propietario={formulario?.propietario ?? null}
        onCerrar={() => setFormulario(null)}
      />

      <ConfirmDialog
        abierto={cambiandoEstado !== null}
        titulo={
          cambiandoEstado?.activo
            ? `¿Desactivar a ${cambiandoEstado.nombreCompleto}?`
            : `¿Activar a ${cambiandoEstado?.nombreCompleto ?? ''}?`
        }
        textoConfirmar={cambiandoEstado?.activo ? 'Desactivar propietario' : 'Activar propietario'}
        variante={cambiandoEstado?.activo ? 'peligro' : 'primario'}
        cargando={cambiarEstado.isPending}
        onConfirmar={() => void confirmarCambioEstado()}
        onCancelar={() => setCambiandoEstado(null)}
      >
        {cambiandoEstado &&
          textoConfirmarEstadoPropietario(cambiandoEstado.activo, cambiandoEstado.totalMascotasActivas)}
      </ConfirmDialog>
    </>
  );
}
