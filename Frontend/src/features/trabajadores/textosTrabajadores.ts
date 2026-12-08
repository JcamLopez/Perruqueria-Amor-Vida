import type { Jornada } from '../../types/trabajadores.types';
import { formatearHora } from '../../utils/citas';

export const NOMBRE_DIA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] as const;
const CORTO_DIA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const;

// Agrupa días seguidos con el mismo horario: ["Lun–Vie · 8:00 a. m. – 5:00 p. m.", "Sáb · …"].
export function resumenHorario(jornadas: Jornada[]): string[] {
  const ordenadas = [...jornadas].sort((a, b) => a.diaSemana - b.diaSemana);
  const firma = (jornada: Jornada) => `${jornada.horaInicio}-${jornada.horaFin}`;
  const grupos: Array<{ desde: number; hasta: number; jornada: Jornada }> = [];
  for (const jornada of ordenadas) {
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.hasta === jornada.diaSemana - 1 && firma(ultimo.jornada) === firma(jornada)) {
      ultimo.hasta = jornada.diaSemana;
    } else {
      grupos.push({ desde: jornada.diaSemana, hasta: jornada.diaSemana, jornada });
    }
  }
  return grupos.map(({ desde, hasta, jornada }) => {
    const dias = desde === hasta ? CORTO_DIA[desde - 1] : `${CORTO_DIA[desde - 1]}–${CORTO_DIA[hasta - 1]}`;
    return `${dias} · ${formatearHora(jornada.horaInicio)} – ${formatearHora(jornada.horaFin)}`;
  });
}
