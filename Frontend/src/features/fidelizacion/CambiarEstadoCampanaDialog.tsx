import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useCambiarEstadoCampana } from '../../hooks/useFidelizacion';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';
import type { Campana } from '../../types/fidelizacion.types';

interface CambiarEstadoCampanaDialogProps {
  campana: Campana | null;
  onCerrar: () => void;
}

function textoActivar(campana: Campana): string {
  if (campana.estado === 'FINALIZADA') {
    return 'Quedará activa, pero no medirá compras porque su rango ya terminó. Edita sus fechas para volver a usarla.';
  }
  if (campana.estado === 'PROGRAMADA') return 'Quedará activa y empezará a medir en su fecha de inicio.';
  return 'Volverá a medir las compras de sus clientes desde hoy.';
}

export function CambiarEstadoCampanaDialog({ campana, onCerrar }: CambiarEstadoCampanaDialogProps) {
  const toast = useToast();
  const cambiarEstado = useCambiarEstadoCampana();

  async function confirmar() {
    if (!campana) return;
    const activar = !campana.activo;
    try {
      const resultado = await cambiarEstado.mutateAsync({ id: campana.id, activo: activar });
      toast.exito(activar ? `${resultado.titulo} está activa de nuevo` : `${resultado.titulo} quedó pausada`);
      onCerrar();
    } catch (error: unknown) {
      toast.error(extraerMensajeError(error));
    }
  }

  return (
    <ConfirmDialog
      abierto={campana !== null}
      titulo={`¿${campana?.activo ? 'Pausar' : 'Activar'} ${campana?.titulo ?? ''}?`}
      textoConfirmar={campana?.activo ? 'Pausar campaña' : 'Activar campaña'}
      variante={campana?.activo ? 'peligro' : 'primario'}
      cargando={cambiarEstado.isPending}
      onConfirmar={() => void confirmar()}
      onCancelar={onCerrar}
    >
      {campana?.activo ? (
        <p>
          Dejará de medir compras, de mostrar su avance en caja y de publicarse. Los premios ya entregados se
          conservan. Puedes reactivarla cuando quieras.
        </p>
      ) : (
        <p>{campana && textoActivar(campana)}</p>
      )}
    </ConfirmDialog>
  );
}
