import { FileUp } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { Alert } from '../../components/ui/Alert';
import { Button, clasesBoton } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { PERMISOS } from '../../config/permisos';
import { useMascota } from '../../hooks/useMascotas';
import { usePermiso } from '../../hooks/usePermiso';
import { extraerMensajeError } from '../../services/api';
import type { MascotaDeOrden } from '../../types/ordenes.types';
import { SeccionConsentimiento } from '../mascotas/SeccionConsentimiento';

export function ModalConsentimiento({ mascotaId, onCerrar }: { mascotaId: number; onCerrar: () => void }) {
  const consulta = useMascota(mascotaId);
  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo="Cargar consentimiento"
      descripcion={consulta.data?.nombre}
      pie={<Button onClick={onCerrar}>Listo</Button>}
    >
      <EstadoConsulta
        cargando={consulta.isPending}
        error={consulta.isError ? extraerMensajeError(consulta.error) : null}
        vacio={false}
        textoCargando="Cargando ficha"
        mensajeVacio=""
        onReintentar={() => void consulta.refetch()}
      >
        {consulta.data && <SeccionConsentimiento mascota={consulta.data} />}
      </EstadoConsulta>
    </Modal>
  );
}

// Advertencia RF-09: no bloquea la orden, pero permite cargar el archivo ahí mismo.
export function AvisoConsentimiento({ mascota }: { mascota: MascotaDeOrden }) {
  const gestionaMascotas = usePermiso(PERMISOS.mascotasGestionar);
  const [subiendo, setSubiendo] = useState(false);

  return (
    <>
      <Alert tono="info" titulo="Falta el consentimiento informado">
        <p>
          {mascota.nombre} no tiene consentimiento cargado. Puedes continuar, pero conviene tenerlo antes de la
          atención.
        </p>
        {gestionaMascotas ? (
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Button tamano="sm" icono={<FileUp aria-hidden className="size-4" />} onClick={() => setSubiendo(true)}>
              Cargar consentimiento
            </Button>
            <Link to={`/panel/mascotas/${mascota.id}`} target="_blank" className={clasesBoton('fantasma', 'sm')}>
              Abrir la ficha en otra pestaña
            </Link>
          </div>
        ) : (
          <p className="mt-2">Pide a alguien con permiso para gestionar mascotas que lo cargue.</p>
        )}
      </Alert>
      {subiendo && <ModalConsentimiento mascotaId={mascota.id} onCerrar={() => setSubiendo(false)} />}
    </>
  );
}
