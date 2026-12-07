import { ExternalLink, Plus } from 'lucide-react';
import { useState } from 'react';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Button, clasesBoton } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { GaleriaLista } from '../../features/galeria/GaleriaLista';
import { PublicacionFormModal } from '../../features/galeria/PublicacionFormModal';
import {
  useCambiarEstadoPublicacion,
  useEliminarPublicacion,
  useGaleria,
  useReordenarGaleria,
} from '../../hooks/useGaleria';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';
import type { PublicacionGaleria } from '../../types/galeria.types';

export function GaleriaPage() {
  const toast = useToast();
  const galeria = useGaleria();
  const reordenar = useReordenarGaleria();
  const cambiarEstado = useCambiarEstadoPublicacion();
  const eliminacion = useEliminarPublicacion();
  const [modal, setModal] = useState<{ abierto: boolean; id: number | null }>({ abierto: false, id: null });
  const [eliminando, setEliminando] = useState<PublicacionGaleria | null>(null);
  const publicaciones = galeria.data ?? [];

  function mover(indice: number, direccion: -1 | 1) {
    const ids = publicaciones.map((publicacion) => publicacion.id);
    const destino = indice + direccion;
    const [movido] = ids.splice(indice, 1);
    if (movido === undefined || destino < 0 || destino > ids.length) return;
    ids.splice(destino, 0, movido);
    reordenar.mutate(ids, { onError: (falla) => toast.error(extraerMensajeError(falla)) });
  }

  function alCambiarEstado(publicacion: PublicacionGaleria, estado: { activo?: boolean; visiblePublico?: boolean }) {
    cambiarEstado.mutate(
      { id: publicacion.id, estado },
      {
        onSuccess: (guardada) => {
          if (estado.activo !== undefined) toast.exito(guardada.activo ? 'Publicación activada' : 'Publicación desactivada');
          else toast.exito(guardada.visiblePublico ? 'Publicación visible' : 'Publicación oculta');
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
      <MetaPrivada titulo="Galería" />
      <EncabezadoPagina
        titulo="Galería"
        descripcion="Transformaciones antes y después y videos que se muestran en la página pública."
        accion={
          <div className="flex flex-col gap-2 sm:flex-row">
            <a href="/#galeria" target="_blank" rel="noreferrer" className={clasesBoton('secundario')}>
              <ExternalLink aria-hidden className="size-4" />
              Ver en la página
            </a>
            <Button icono={<Plus aria-hidden className="size-4" />} onClick={() => setModal({ abierto: true, id: null })}>
              Nueva publicación
            </Button>
          </div>
        }
      />
      <EstadoConsulta
        cargando={galeria.isPending}
        error={galeria.isError ? extraerMensajeError(galeria.error) : null}
        vacio={publicaciones.length === 0}
        textoCargando="Cargando galería"
        mensajeVacio="Aún no hay publicaciones. Crea una transformación o agrega un video."
        onReintentar={() => void galeria.refetch()}
      >
        <p className="mb-3 text-sm text-texto-suave">
          El orden de esta lista es el de la página. Usa las flechas para moverlas.
        </p>
        <GaleriaLista
          publicaciones={publicaciones}
          ocupado={reordenar.isPending || cambiarEstado.isPending}
          onMover={mover}
          onEditar={(publicacion) => setModal({ abierto: true, id: publicacion.id })}
          onCambiarEstado={alCambiarEstado}
          onEliminar={setEliminando}
        />
      </EstadoConsulta>

      <PublicacionFormModal
        abierto={modal.abierto}
        publicacionId={modal.id}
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
        Se eliminará “{eliminando?.titulo}” junto con sus imágenes. Si solo quieres quitarla de la página, usa Ocultar.
      </ConfirmDialog>
    </>
  );
}
