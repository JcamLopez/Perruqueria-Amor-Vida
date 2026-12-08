import { useEffect, useId, useState, type FormEvent } from 'react';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { ControlSegmentado } from '../../components/ui/ControlSegmentado';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Textarea } from '../../components/ui/Textarea';
import { useGestionarCita } from '../../hooks/useCitas';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';
import type { AccionCita, Cita, FranjaCita } from '../../types/citas.types';
import { ETIQUETA_FRANJA, textoCuando } from '../../utils/citas';
import { hoyCalendario } from '../../utils/fechas';

export type ModoGestion = 'CONFIRMAR' | 'REPROGRAMAR' | 'NOTAS';

const TITULOS: Readonly<Record<ModoGestion, string>> = {
  CONFIRMAR: 'Confirmar cita',
  REPROGRAMAR: 'Reprogramar cita',
  NOTAS: 'Notas internas',
};

const OPCIONES_FRANJA = (['MANANA', 'TARDE'] as const).map((valor) => ({ valor, etiqueta: ETIQUETA_FRANJA[valor] }));

interface GestionCitaModalProps {
  cita: Cita | null;
  modo: ModoGestion;
  onCerrar: () => void;
}

export function GestionCitaModal({ cita, modo, onCerrar }: GestionCitaModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const gestion = useGestionarCita();
  const [fecha, setFecha] = useState('');
  const [franja, setFranja] = useState<FranjaCita>('MANANA');
  const [hora, setHora] = useState('');
  const [notas, setNotas] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!cita) return;
    setFecha(cita.fechaSolicitada);
    setFranja(cita.franja);
    setHora(cita.horaConfirmada ?? '');
    setNotas(cita.notasInternas ?? '');
    setError(null);
  }, [cita]);

  if (!cita) return null;

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!cita) return;
    if (modo === 'REPROGRAMAR' && (!fecha || fecha < hoyCalendario())) {
      setError('Elige hoy o una fecha posterior');
      return;
    }
    const notasInternas = notas.trim() || null;
    const accion: AccionCita =
      modo === 'CONFIRMAR'
        ? { accion: 'CONFIRMAR', horaConfirmada: hora || null, notasInternas }
        : modo === 'REPROGRAMAR'
          ? { accion: 'REPROGRAMAR', fechaSolicitada: fecha, franja, horaConfirmada: hora || null, notasInternas }
          : { accion: 'NOTAS', notasInternas };
    gestion.mutate(
      { id: cita.id, accion },
      {
        onSuccess: () => {
          toast.exito(modo === 'CONFIRMAR' ? 'Cita confirmada' : modo === 'REPROGRAMAR' ? 'Cita reprogramada' : 'Notas guardadas');
          onCerrar();
        },
        onError: (falla) => setError(extraerMensajeError(falla)),
      },
    );
  }

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={TITULOS[modo]}
      descripcion={`${cita.nombreMascota} · ${cita.codigo}`}
      bloqueado={gestion.isPending}
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={gestion.isPending}>
            Cancelar
          </Button>
          <Button type="submit" form={idFormulario} cargando={gestion.isPending}>
            {modo === 'CONFIRMAR' ? 'Confirmar' : 'Guardar'}
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-5">
        {error && <Alert tono="error">{error}</Alert>}
        {modo === 'CONFIRMAR' && (
          <p className="text-sm text-texto first-letter:uppercase">Solicitada para el {textoCuando(cita)}.</p>
        )}
        {modo === 'REPROGRAMAR' && (
          <>
            <Input
              etiqueta="Nueva fecha"
              type="date"
              min={hoyCalendario()}
              value={fecha}
              onChange={(evento) => setFecha(evento.target.value)}
            />
            <ControlSegmentado etiqueta="Franja" opciones={OPCIONES_FRANJA} valor={franja} onCambiar={setFranja} anchoCompleto />
          </>
        )}
        {modo !== 'NOTAS' && (
          <Input
            etiqueta="Hora exacta (opcional)"
            type="time"
            value={hora}
            onChange={(evento) => setHora(evento.target.value)}
            ayuda="Se incluye en el mensaje de confirmación por WhatsApp."
          />
        )}
        <Textarea
          etiqueta="Notas internas (opcional)"
          rows={3}
          maxLength={1000}
          longitudActual={notas.length}
          value={notas}
          onChange={(evento) => setNotas(evento.target.value)}
          ayuda="Solo las ve el equipo."
        />
      </form>
    </Modal>
  );
}
