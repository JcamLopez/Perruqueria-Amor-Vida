import { useEffect, useState } from 'react';
import { Alert } from '../../components/ui/Alert';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useCambiarEstadoMascota } from '../../hooks/useMascotas';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';
import type { Mascota } from '../../types/mascotas.types';

interface CambiarEstadoMascotaDialogProps {
  mascota: Mascota | null;
  onCerrar: () => void;
}

// Activa o desactiva una mascota. Si el Backend lo impide, el motivo queda visible dentro del diálogo.
export function CambiarEstadoMascotaDialog({ mascota, onCerrar }: CambiarEstadoMascotaDialogProps) {
  const toast = useToast();
  const cambiarEstado = useCambiarEstadoMascota();
  const [errorServidor, setErrorServidor] = useState<string | null>(null);

  useEffect(() => {
    setErrorServidor(null);
  }, [mascota]);

  const desactivar = mascota?.activo ?? false;
  const propietarioInactivo = mascota !== null && !mascota.propietario.activo;

  async function confirmar() {
    if (!mascota) return;
    try {
      await cambiarEstado.mutateAsync({ id: mascota.id, activo: !desactivar });
      toast.exito(desactivar ? 'Mascota desactivada' : 'Mascota activada');
      onCerrar();
    } catch (error: unknown) {
      setErrorServidor(extraerMensajeError(error));
    }
  }

  return (
    <ConfirmDialog
      abierto={mascota !== null}
      titulo={desactivar ? `¿Desactivar a ${mascota?.nombre ?? ''}?` : `¿Activar a ${mascota?.nombre ?? ''}?`}
      textoConfirmar={desactivar ? 'Desactivar mascota' : 'Activar mascota'}
      variante={desactivar ? 'peligro' : 'primario'}
      cargando={cambiarEstado.isPending}
      onConfirmar={() => void confirmar()}
      onCancelar={onCerrar}
    >
      <div className="flex flex-col gap-3">
        <p>
          {desactivar
            ? 'Dejará de aparecer para nuevas atenciones. Su ficha, su consentimiento y su historial se conservan.'
            : 'Volverá a estar disponible para registrar atenciones.'}
        </p>
        {!desactivar && propietarioInactivo && !errorServidor && (
          <Alert tono="info">
            Su propietario, {mascota.propietario.nombreCompleto}, está inactivo. Reactívalo primero para poder activar
            esta mascota.
          </Alert>
        )}
        {errorServidor && <Alert tono="error">{errorServidor}</Alert>}
      </div>
    </ConfirmDialog>
  );
}
