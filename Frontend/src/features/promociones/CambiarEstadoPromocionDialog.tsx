import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useCambiarEstadoPromocion } from '../../hooks/usePromociones';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';
import type { Promocion } from '../../types/promociones.types';

interface CambiarEstadoPromocionDialogProps {
  promocion: Promocion | null;
  onCerrar: () => void;
  onEditar: (promocion: Promocion) => void;
}

function textoActivar(promocion: Promocion): string {
  if (promocion.estadoVigencia === 'PROGRAMADA') return 'Quedará activa y empezará a aplicar en su fecha de inicio.';
  if (promocion.estadoVigencia === 'VENCIDA') {
    return 'Quedará activa, pero no se aplicará porque ya venció. Edita sus fechas para volver a usarla.';
  }
  return 'Volverá a aplicarse en las atenciones desde hoy.';
}

export function CambiarEstadoPromocionDialog({ promocion, onCerrar, onEditar }: CambiarEstadoPromocionDialogProps) {
  const toast = useToast();
  const cambiarEstado = useCambiarEstadoPromocion();
  // Con el ítem inactivo no se puede reactivar: se ofrece editarla.
  const bloqueada = promocion !== null && !promocion.activo && promocion.itemInactivo;

  async function confirmar() {
    if (!promocion) return;
    if (bloqueada) {
      onCerrar();
      onEditar(promocion);
      return;
    }
    const activar = !promocion.activo;
    try {
      const resultado = await cambiarEstado.mutateAsync({ id: promocion.id, activo: activar });
      toast.exito(activar ? `${resultado.nombre} está activa de nuevo` : `${resultado.nombre} quedó inactiva`);
      onCerrar();
    } catch (error: unknown) {
      toast.error(extraerMensajeError(error));
    }
  }

  const titulo = bloqueada
    ? `No se puede activar ${promocion.nombre}`
    : `¿${promocion?.activo ? 'Desactivar' : 'Activar'} ${promocion?.nombre ?? ''}?`;

  return (
    <ConfirmDialog
      abierto={promocion !== null}
      titulo={titulo}
      textoConfirmar={bloqueada ? 'Editar promoción' : promocion?.activo ? 'Desactivar promoción' : 'Activar promoción'}
      variante={promocion?.activo ? 'peligro' : 'primario'}
      cargando={cambiarEstado.isPending}
      onConfirmar={() => void confirmar()}
      onCancelar={onCerrar}
    >
      {bloqueada ? (
        <p>El ítem al que aplica está inactivo. Elige otro o reactívalo.</p>
      ) : promocion?.activo ? (
        <p>Dejará de aplicarse y de mostrarse en la página pública. Puedes reactivarla cuando quieras.</p>
      ) : (
        <p>{promocion && textoActivar(promocion)}</p>
      )}
    </ConfirmDialog>
  );
}
