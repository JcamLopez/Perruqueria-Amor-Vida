import { Ban, CircleCheck, FileUp, Play, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ACCIONES_ESTADO_ORDEN } from '../../config/ordenes';
import { PERMISOS } from '../../config/permisos';
import { useCambiarEstadoOrden, useMascotaParaOrden } from '../../hooks/useOrdenes';
import { usePermiso } from '../../hooks/usePermiso';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';
import type { EstadoOrden, Orden } from '../../types/ordenes.types';
import { ModalConsentimiento } from './AvisoConsentimiento';

type Destino = Exclude<EstadoOrden, 'PENDIENTE'>;

export interface CambioEstado {
  orden: Orden;
  destino: Destino;
}

const ICONOS: Record<Destino, LucideIcon> = { EN_PROCESO: Play, FINALIZADO: CircleCheck, CANCELADO: Ban };

interface BotonesEstadoProps {
  orden: Orden;
  onElegir: (cambio: CambioEstado) => void;
  tamano?: 'sm' | 'md';
}

// Solo ofrece las transiciones que el servidor declara válidas.
export function BotonesEstado({ orden, onElegir, tamano = 'sm' }: BotonesEstadoProps) {
  return (
    <>
      {orden.transiciones
        .filter((destino): destino is Destino => destino !== 'PENDIENTE')
        .map((destino) => {
          const Icono = ICONOS[destino];
          return (
            <Button
              key={destino}
              tamano={tamano}
              variante={destino === 'CANCELADO' ? 'fantasma' : tamano === 'sm' ? 'secundario' : 'primario'}
              icono={<Icono aria-hidden className="size-4" />}
              onClick={() => onElegir({ orden, destino })}
            >
              {ACCIONES_ESTADO_ORDEN[destino]}
            </Button>
          );
        })}
    </>
  );
}

const TITULOS: Record<Destino, string> = {
  EN_PROCESO: '¿Iniciar la atención?',
  FINALIZADO: '¿Finalizar la orden?',
  CANCELADO: '¿Cancelar la orden?',
};

function Dialogo({ orden, destino, onCerrar }: CambioEstado & { onCerrar: () => void }) {
  const toast = useToast();
  const cambiar = useCambiarEstadoOrden();
  const gestionaMascotas = usePermiso(PERMISOS.mascotasGestionar);
  const mascotaActual = useMascotaParaOrden(orden.mascota.id);
  const [subiendo, setSubiendo] = useState(false);
  const tieneConsentimiento = mascotaActual.data?.tieneConsentimiento ?? orden.mascota.tieneConsentimiento;
  const iniciaSinConsentimiento = destino === 'EN_PROCESO' && !tieneConsentimiento;

  async function confirmar() {
    try {
      await cambiar.mutateAsync({ id: orden.id, estado: destino });
      toast.exito('Estado actualizado');
    } catch (error: unknown) {
      toast.error(extraerMensajeError(error));
    }
    onCerrar();
  }

  if (subiendo) {
    return <ModalConsentimiento mascotaId={orden.mascota.id} onCerrar={() => setSubiendo(false)} />;
  }

  return (
    <ConfirmDialog
      abierto
      titulo={TITULOS[destino]}
      textoConfirmar={iniciaSinConsentimiento ? 'Iniciar sin consentimiento' : ACCIONES_ESTADO_ORDEN[destino]}
      textoCancelar="Volver"
      variante={destino === 'CANCELADO' ? 'peligro' : 'primario'}
      cargando={cambiar.isPending}
      onConfirmar={() => void confirmar()}
      onCancelar={onCerrar}
    >
      <div className="flex flex-col gap-3">
        {orden.mascota.esBravo && destino === 'EN_PROCESO' && (
          <Alert tono="error" titulo="Mascota brava: manipular con precaución">
            {orden.mascota.descripcion ?? 'No hay notas de manejo registradas.'}
          </Alert>
        )}
        {iniciaSinConsentimiento && (
          <Alert tono="info" titulo="Falta el consentimiento informado">
            <p>{orden.mascota.nombre} no tiene consentimiento cargado.</p>
            {gestionaMascotas && (
              <Button
                tamano="sm"
                className="mt-3"
                icono={<FileUp aria-hidden className="size-4" />}
                onClick={() => setSubiendo(true)}
              >
                Cargar consentimiento
              </Button>
            )}
          </Alert>
        )}
        {destino === 'EN_PROCESO' && (
          <p>La orden de {orden.mascota.nombre} quedará en proceso. Podrás agregar extras durante la atención.</p>
        )}
        {destino === 'FINALIZADO' && (
          <p>La orden de {orden.mascota.nombre} quedará finalizada y ya no se podrá editar ni reabrir.</p>
        )}
        {destino === 'CANCELADO' && (
          <p>
            La orden de {orden.mascota.nombre} quedará cancelada. Se conserva en el historial y no se puede reabrir.
          </p>
        )}
      </div>
    </ConfirmDialog>
  );
}

export function CambiarEstadoOrdenDialog({ cambio, onCerrar }: { cambio: CambioEstado | null; onCerrar: () => void }) {
  return cambio ? <Dialogo {...cambio} onCerrar={onCerrar} /> : null;
}
