import { CalendarClock } from 'lucide-react';
import type { Cita } from '../../types/citas.types';
import { ETIQUETA_TAMANO, textoCuando, textoItems } from '../../utils/citas';

// Datos que dejó el cliente al agendar: sirven para encontrar o registrar la mascota.
export function AvisoCitaOrden({ cita }: { cita: Cita }) {
  return (
    <div className="flex gap-3 rounded-control border border-marca-100 bg-marca-50 p-4 text-sm text-texto">
      <CalendarClock aria-hidden className="mt-0.5 size-5 shrink-0 text-marca-700" />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-semibold">
          Desde la cita <span className="font-mono">{cita.codigo}</span>
        </p>
        <p className="first-letter:uppercase">{textoCuando(cita)}</p>
        <p className="break-words">
          {cita.nombreMascota} ({cita.especie === 'PERRO' ? 'perro' : 'gato'}, {ETIQUETA_TAMANO[cita.tamano].toLowerCase()}) ·{' '}
          {cita.nombreCliente} · {cita.telefono}
          {cita.documentoCliente && ` · CC ${cita.documentoCliente}`}
        </p>
        <p>Solicitó: {textoItems(cita)}</p>
        <p className="text-texto-suave">
          Busca la mascota o regístrala si es nueva. Al guardar, la cita quedará como atendida.
        </p>
      </div>
    </div>
  );
}
