import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useCambiarEstadoPaquete } from '../../hooks/usePaquetes';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';
import type { Paquete } from '../../types/paquetes.types';

interface CambiarEstadoPaqueteDialogProps {
  paquete: Paquete | null;
  onCerrar: () => void;
  onEditar: (paquete: Paquete) => void;
}

export function CambiarEstadoPaqueteDialog({ paquete, onCerrar, onEditar }: CambiarEstadoPaqueteDialogProps) {
  const toast = useToast();
  const cambiarEstado = useCambiarEstadoPaquete();
  // Un paquete con servicios inactivos no se puede reactivar: se ofrece editarlo.
  const bloqueado = paquete !== null && !paquete.activo && paquete.tieneServiciosInactivos;

  async function confirmar() {
    if (!paquete) return;
    if (bloqueado) {
      onCerrar();
      onEditar(paquete);
      return;
    }
    const activar = !paquete.activo;
    try {
      const resultado = await cambiarEstado.mutateAsync({ id: paquete.id, activo: activar });
      toast.exito(activar ? `${resultado.nombre} está activo de nuevo` : `${resultado.nombre} quedó inactivo`);
      onCerrar();
    } catch (error: unknown) {
      toast.error(extraerMensajeError(error));
    }
  }

  const titulo = bloqueado
    ? `No se puede activar ${paquete.nombre}`
    : `¿${paquete?.activo ? 'Desactivar' : 'Activar'} ${paquete?.nombre ?? ''}?`;

  return (
    <ConfirmDialog
      abierto={paquete !== null}
      titulo={titulo}
      textoConfirmar={bloqueado ? 'Editar paquete' : paquete?.activo ? 'Desactivar paquete' : 'Activar paquete'}
      variante={paquete?.activo ? 'peligro' : 'primario'}
      cargando={cambiarEstado.isPending}
      onConfirmar={() => void confirmar()}
      onCancelar={onCerrar}
    >
      {bloqueado ? (
        <p>Incluye un servicio inactivo. Quítalo del paquete o reactiva el servicio.</p>
      ) : paquete?.activo ? (
        <p>
          No se podrá usar en nuevas órdenes y dejará de mostrarse en la página pública. Su historial se conserva y
          puedes reactivarlo cuando quieras.
        </p>
      ) : (
        <p>Volverá a estar disponible para nuevas órdenes.</p>
      )}
    </ConfirmDialog>
  );
}
