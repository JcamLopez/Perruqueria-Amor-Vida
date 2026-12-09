import { ExternalLink, Plus } from 'lucide-react';
import { useState } from 'react';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Button, clasesBoton } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { AnimalesLista } from '../../features/adopcion/AnimalesLista';
import { AnimalFormModal } from '../../features/adopcion/AnimalFormModal';
import { useAnimales, useCambiarEstadoAnimal, useEliminarAnimal, useReordenarAnimales } from '../../hooks/useAdopcion';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';
import type { AnimalAdopcion, CambioEstadoAnimal } from '../../types/adopcion.types';

export function AdopcionPage() {
  const toast = useToast();
  const consulta = useAnimales();
  const reordenar = useReordenarAnimales();
  const cambiarEstado = useCambiarEstadoAnimal();
  const eliminacion = useEliminarAnimal();
  // null = cerrado.
  const [modal, setModal] = useState<{ id: number | null } | null>(null);
  const [eliminando, setEliminando] = useState<AnimalAdopcion | null>(null);
  const animales = consulta.data ?? [];

  const alFallar = (falla: unknown) => toast.error(extraerMensajeError(falla));

  function mover(indice: number, direccion: -1 | 1) {
    const ids = animales.map((animal) => animal.id);
    ids.splice(indice + direccion, 0, ...ids.splice(indice, 1));
    reordenar.mutate(ids, { onError: alFallar });
  }

  function alCambiarEstado(animal: AnimalAdopcion, cambio: CambioEstadoAnimal) {
    cambiarEstado.mutate(
      { id: animal.id, cambio },
      {
        onSuccess: (guardado) => {
          if (cambio.estado) {
            toast.exito(`${guardado.nombre} quedó como ${guardado.estado === 'ADOPTADO' ? 'adoptado' : 'disponible'}`);
          } else {
            toast.exito(guardado.visiblePublico ? 'Visible en la página' : 'Oculto de la página');
          }
        },
        onError: alFallar,
      },
    );
  }

  function eliminar() {
    if (!eliminando) return;
    eliminacion.mutate(eliminando.id, {
      onSuccess: () => toast.exito('Animal eliminado'),
      onError: alFallar,
      onSettled: () => setEliminando(null),
    });
  }

  return (
    <>
      <MetaPrivada titulo="Adopción" />
      <EncabezadoPagina
        titulo="Adopción"
        descripcion="Animales que buscan hogar. En la web solo se muestran; te escriben por WhatsApp o van al local."
        accion={
          <div className="flex flex-col gap-2 sm:flex-row">
            <a href="/adopcion" target="_blank" rel="noreferrer" className={clasesBoton('secundario')}>
              <ExternalLink aria-hidden className="size-4" />
              Ver en la página
            </a>
            <Button icono={<Plus aria-hidden className="size-4" />} onClick={() => setModal({ id: null })}>
              Nuevo animal
            </Button>
          </div>
        }
      />
      <EstadoConsulta
        cargando={consulta.isPending}
        error={consulta.isError ? extraerMensajeError(consulta.error) : null}
        vacio={animales.length === 0}
        textoCargando="Cargando animales"
        mensajeVacio="Aún no hay animales en adopción."
        onReintentar={() => void consulta.refetch()}
      >
        <AnimalesLista
          animales={animales}
          ocupado={reordenar.isPending || cambiarEstado.isPending}
          onMover={mover}
          onEditar={(animal) => setModal({ id: animal.id })}
          onCambiarEstado={alCambiarEstado}
          onEliminar={setEliminando}
        />
      </EstadoConsulta>

      {modal && <AnimalFormModal animalId={modal.id} onCerrar={() => setModal(null)} />}
      <ConfirmDialog
        abierto={eliminando !== null}
        titulo="Eliminar animal"
        textoConfirmar="Eliminar"
        variante="peligro"
        cargando={eliminacion.isPending}
        onConfirmar={eliminar}
        onCancelar={() => setEliminando(null)}
      >
        Se eliminará a {eliminando?.nombre} con todas sus fotos. Si ya encontró hogar y quieres conservar el registro, usa
        “Marcar adoptado”.
      </ConfirmDialog>
    </>
  );
}
