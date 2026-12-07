import { ControlSegmentado } from '../../components/ui/ControlSegmentado';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { OPCIONES_PERIODO } from '../../config/dashboard';
import type { PeriodoDashboard } from '../../types/dashboard.types';
import { hoyCalendario } from '../../utils/fechas';

interface SelectorPeriodoProps {
  periodo: PeriodoDashboard;
  desde: string;
  hasta: string;
  errorRango: string | null;
  onCambiarPeriodo: (periodo: PeriodoDashboard) => void;
  onCambiarFechas: (cambios: { desde?: string; hasta?: string }) => void;
}

export function SelectorPeriodo({
  periodo,
  desde,
  hasta,
  errorRango,
  onCambiarPeriodo,
  onCambiarFechas,
}: SelectorPeriodoProps) {
  return (
    <div className="flex flex-col gap-3">
      {/* En pantallas angostas los cinco botones no caben: se usa una lista desplegable. */}
      <div className="sm:hidden">
        <Select
          etiqueta="Periodo"
          opciones={OPCIONES_PERIODO}
          value={periodo}
          onChange={(evento) => onCambiarPeriodo(evento.target.value as PeriodoDashboard)}
        />
      </div>
      <div className="hidden sm:block">
        <ControlSegmentado etiqueta="Periodo" opciones={OPCIONES_PERIODO} valor={periodo} onCambiar={onCambiarPeriodo} />
      </div>
      {periodo === 'rango' && (
        <div className="grid gap-3 sm:max-w-md sm:grid-cols-2">
          <Input
            etiqueta="Desde"
            type="date"
            value={desde}
            max={hasta || hoyCalendario()}
            onChange={(evento) => onCambiarFechas({ desde: evento.target.value })}
          />
          <Input
            etiqueta="Hasta"
            type="date"
            value={hasta}
            min={desde || undefined}
            error={errorRango ?? undefined}
            onChange={(evento) => onCambiarFechas({ hasta: evento.target.value })}
          />
        </div>
      )}
    </div>
  );
}
