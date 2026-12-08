import { ExternalLink, Plus } from 'lucide-react';
import { useState } from 'react';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Button, clasesBoton } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { GanadorFormModal } from '../../features/ganadores/GanadorFormModal';
import { GanadoresLista } from '../../features/ganadores/GanadoresLista';
import {
  useCambiarEstadoGanador,
  useEliminarGanador,
  useGanadores,
  useReordenarGanadores,
} from '../../hooks/useGanadores';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';
import type { Ganador } from '../../types/ganadores.types';

export function GanadoresPage() {
  const toast = useToast();
  const consulta = useGanadores();
  const reordenar = useReordenarGanadores();
  const cambiarEstado = useCambiarEstadoGanador();
  const eliminacion = useEliminarGanador();
  const [modal, setModal] = useState<{ abierto: boolean; id: number | null }>({ abierto: false, id: null });
  const [eliminando, setEliminando] = useState<Ganador | null>(null);
  const ganadores = consulta.data ?? [];

  function mover(indice: number, direccion: -1 | 1) {
    const ids = ganadores.map((ganador) => ganador.id);
    const destino = indice + direccion;
    const [movido] = ids.splice(indice, 1);
    if (movido === undefined || destino < 0 || destino > ids.length) return;
    ids.splice(destino, 0, movido);
    reordenar.mutate(ids, { onError: (falla) => toast.error(extraerMensajeError(falla)) });
  }

  function alCambiarEstado(ganador: Ganador, estado: { activo?: boolean; visiblePublico?: boolean }) {
    cambiarEstado.mutate(
      { id: ganador.id, estado },
      {
        onSuccess: (guardado) => {
          if (estado.activo !== undefined) toast.exito(guardado.activo ? 'Publicación activada' : 'Publicación desactivada');
          else toast.exito(guardado.visiblePublico ? 'Publicación visible' : 'Publicación oculta');
        },
        onError: (falla) => toast.error(extraerMensajeError(falla)),
      },
    );
  }

  function eliminar() {
    if (!eliminando) return;
    eliminacion.mutate(eliminando.id, {
      onSuccess: () => toast.exito('Publicación eliminada'),
      onError: (falla) => toast.error(extraerMensajeError(falla)),
      onSettled: () => setEliminando(null),
    });
  }

  return (
    <>
      <MetaPrivada titulo="Ganadores" />
      <EncabezadoPagina
        titulo="Ganadores"
        descripcion="Personas y mascotas premiadas que se muestran en la página pública."
        accion={
          <div className="flex flex-col gap-2 sm:flex-row">
            <a href="/#ganadores" target="_blank" rel="noreferrer" className={clasesBoton('secundario')}>
              <ExternalLink aria-hidden className="size-4" />
              Ver en la página
            </a>
            <Button icono={<Plus aria-hidden className="size-4" />} onClick={() => setModal({ abierto: true, id: null })}>
              Nuevo ganador
            </Button>
          </div>
        }
      />
      <EstadoConsulta
        cargando={consulta.isPending}
        error={consulta.isError ? extraerMensajeError(consulta.error) : null}
        vacio={ganadores.length === 0}
        textoCargando="Cargando ganadores"
        mensajeVacio="Aún no hay ganadores publicados."
        onReintentar={() => void consulta.refetch()}
      >
        <p className="mb-3 text-sm text-texto-suave">
          El orden de esta lista es el de la página, que muestra los 12 primeros publicados.
        </p>
        <GanadoresLista
          ganadores={ganadores}
          ocupado={reordenar.isPending || cambiarEstado.isPending}
          onMover={mover}
          onEditar={(ganador) => setModal({ abierto: true, id: ganador.id })}
          onCambiarEstado={alCambiarEstado}
          onEliminar={setEliminando}
        />
      </EstadoConsulta>

      <GanadorFormModal
        abierto={modal.abierto}
        ganadorId={modal.id}
        onCerrar={() => setModal((actual) => ({ ...actual, abierto: false }))}
      />
      <ConfirmDialog
        abierto={eliminando !== null}
        titulo="Eliminar publicación"
        textoConfirmar="Eliminar"
        variante="peligro"
        cargando={eliminacion.isPending}
        onConfirmar={eliminar}
        onCancelar={() => setEliminando(null)}
      >
        Se eliminará la publicación de {eliminando?.nombreGanador} junto con su foto. Si solo quieres quitarla de la página,
        usa Ocultar.
      </ConfirmDialog>
    </>
  );
}
