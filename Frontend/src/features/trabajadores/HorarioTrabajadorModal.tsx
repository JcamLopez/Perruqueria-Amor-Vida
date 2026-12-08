import { CopyCheck } from 'lucide-react';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Switch } from '../../components/ui/Switch';
import { useActualizarHorario } from '../../hooks/useTrabajadores';
import { useToast } from '../../hooks/useToast';
import { aJornadas, desdeJornadas, validarDia, type DiaHorarioFormulario } from '../../schemas/trabajadores.schema';
import { extraerMensajeError } from '../../services/api';
import type { Trabajador } from '../../types/trabajadores.types';
import { cn } from '../../utils/cn';
import { NOMBRE_DIA } from './textosTrabajadores';

interface HorarioTrabajadorModalProps {
  trabajador: Trabajador | null;
  onCerrar: () => void;
}

// Editor semanal: qué días trabaja, en qué horario y si tiene almuerzo.
export function HorarioTrabajadorModal({ trabajador, onCerrar }: HorarioTrabajadorModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const guardar = useActualizarHorario();
  const [dias, setDias] = useState<DiaHorarioFormulario[]>(() => desdeJornadas([]));
  const [intentado, setIntentado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!trabajador) return;
    setDias(desdeJornadas(trabajador.horarios));
    setIntentado(false);
    setError(null);
  }, [trabajador]);

  if (!trabajador) return null;

  const errores = dias.map(validarDia);
  const cambiar = (indice: number, cambios: Partial<DiaHorarioFormulario>) =>
    setDias((actuales) => actuales.map((dia, i) => (i === indice ? { ...dia, ...cambios } : dia)));

  // Copia el horario del lunes a martes–viernes.
  function copiarLunes() {
    setDias((actuales) => actuales.map((dia, indice) => (indice >= 1 && indice <= 4 ? { ...actuales[0]! } : dia)));
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!trabajador) return;
    setIntentado(true);
    if (errores.some(Boolean)) return;
    guardar.mutate(
      { id: trabajador.id, horarios: aJornadas(dias) },
      {
        onSuccess: () => {
          toast.exito(`Horario de ${trabajador.nombrePublico} guardado`);
          onCerrar();
        },
        onError: (falla) => setError(extraerMensajeError(falla)),
      },
    );
  }

  const sinDias = dias.every((dia) => !dia.trabaja);

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo="Horario semanal"
      descripcion={`${trabajador.nombrePublico} · En la página pública solo se muestran los días que atiende; las horas son de uso interno.`}
      tamano="lg"
      bloqueado={guardar.isPending}
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={guardar.isPending}>
            Cancelar
          </Button>
          <Button type="submit" form={idFormulario} cargando={guardar.isPending}>
            Guardar horario
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-4">
        {error && <Alert tono="error">{error}</Alert>}
        {sinDias && (
          <Alert tono="info">Sin días de trabajo no aparecerá en la agenda pública ni recibirá citas en línea.</Alert>
        )}
        <Button
          variante="fantasma"
          tamano="sm"
          icono={<CopyCheck aria-hidden className="size-4" />}
          onClick={copiarLunes}
          className="self-start"
        >
          Copiar el lunes de martes a viernes
        </Button>
        <ul className="flex flex-col gap-3">
          {dias.map((dia, indice) => {
            const mensaje = intentado ? errores[indice] : null;
            return (
              <li
                key={NOMBRE_DIA[indice]}
                className={cn(
                  'flex flex-col gap-3 rounded-control border p-3 transition-colors',
                  dia.trabaja ? 'border-borde bg-superficie' : 'border-dashed border-borde bg-fondo',
                  mensaje && 'border-peligro',
                )}
              >
                <Switch
                  etiqueta={<span className="font-semibold">{NOMBRE_DIA[indice]}</span>}
                  descripcion={dia.trabaja ? undefined : 'No trabaja'}
                  activado={dia.trabaja}
                  onCambiar={(trabaja) => cambiar(indice, { trabaja })}
                />
                {dia.trabaja && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        etiqueta="Entrada"
                        type="time"
                        step={300}
                        value={dia.horaInicio}
                        onChange={(evento) => cambiar(indice, { horaInicio: evento.target.value })}
                      />
                      <Input
                        etiqueta="Salida"
                        type="time"
                        step={300}
                        value={dia.horaFin}
                        onChange={(evento) => cambiar(indice, { horaFin: evento.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Checkbox
                        etiqueta="Con almuerzo"
                        checked={dia.conAlmuerzo}
                        onChange={(evento) => cambiar(indice, { conAlmuerzo: evento.target.checked })}
                      />
                      {dia.conAlmuerzo && (
                        <div className="grid grid-cols-2 gap-2">
                          <Input
                            etiqueta="Almuerzo desde"
                            type="time"
                            step={300}
                            value={dia.almuerzoInicio}
                            onChange={(evento) => cambiar(indice, { almuerzoInicio: evento.target.value })}
                          />
                          <Input
                            etiqueta="Hasta"
                            type="time"
                            step={300}
                            value={dia.almuerzoFin}
                            onChange={(evento) => cambiar(indice, { almuerzoFin: evento.target.value })}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
                {mensaje && (
                  <p role="alert" className="text-sm text-peligro">
                    {mensaje}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </form>
    </Modal>
  );
}
