import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useRedimirPremio } from '../../hooks/useFidelizacion';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';

export interface PremioPorEntregar {
  campanaId: number;
  titulo: string;
  recompensa: string;
  propietarioId: number;
  nombreCliente: string;
}

interface RedimirPremioDialogProps {
  premio: PremioPorEntregar | null;
  onCerrar: () => void;
}

export function RedimirPremioDialog({ premio, onCerrar }: RedimirPremioDialogProps) {
  const toast = useToast();
  const redimir = useRedimirPremio();

  async function confirmar() {
    if (!premio) return;
    try {
      await redimir.mutateAsync({ campanaId: premio.campanaId, propietarioId: premio.propietarioId });
      toast.exito(`Premio entregado a ${premio.nombreCliente}`);
      onCerrar();
    } catch (error: unknown) {
      // Un rechazo (p. ej. ya entregado por otra persona) deja el progreso al día tras recargar.
      toast.error(extraerMensajeError(error));
      onCerrar();
    }
  }

  return (
    <ConfirmDialog
      abierto={premio !== null}
      titulo="Registrar entrega del premio"
      textoConfirmar="Confirmar entrega"
      textoCancelar="Todavía no"
      cargando={redimir.isPending}
      onConfirmar={() => void confirmar()}
      onCancelar={onCerrar}
    >
      {premio && (
        <div className="flex flex-col gap-2">
          <p>
            Vas a registrar que entregaste <strong>{premio.recompensa}</strong> a <strong>{premio.nombreCliente}</strong>{' '}
            por la campaña «{premio.titulo}».
          </p>
          <p className="text-texto-suave">Queda guardado con tu nombre y la fecha, y no se puede deshacer.</p>
        </div>
      )}
    </ConfirmDialog>
  );
}
