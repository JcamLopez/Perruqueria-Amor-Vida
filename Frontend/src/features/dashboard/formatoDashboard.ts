import type { Granularidad, PeriodoDashboard, ResumenDashboard } from '../../types/dashboard.types';
import { formatearFechaCalendario } from '../../utils/fechas';

const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

// Las claves son fechas de calendario del negocio: se interpretan en UTC para que la zona del navegador no las mueva.
function partes(clave: string) {
  const [dia = '', hora] = clave.split('T');
  const [anio = 0, mes = 1, numero = 1] = dia.split('-').map(Number);
  return { anio, mes, numero, hora: hora === undefined ? null : Number(hora), diaSemana: new Date(Date.UTC(anio, mes - 1, numero)).getUTCDay() };
}

function horaTexto(hora: number): string {
  const sufijo = hora < 12 ? 'a. m.' : 'p. m.';
  return `${hora % 12 === 0 ? 12 : hora % 12} ${sufijo}`;
}

// Texto corto bajo cada barra del gráfico.
export function etiquetaEje(clave: string, granularidad: Granularidad, periodo: PeriodoDashboard, anios: boolean): string {
  const p = partes(clave);
  if (granularidad === 'hora') return String(p.hora);
  if (granularidad === 'mes') return anios ? `${MESES_CORTOS[p.mes - 1]} ${String(p.anio).slice(2)}` : (MESES_CORTOS[p.mes - 1] ?? '');
  return periodo === 'semana' ? `${DIAS_CORTOS[p.diaSemana]} ${p.numero}` : String(p.numero);
}

// Texto completo del punto seleccionado.
export function etiquetaDetalle(clave: string, granularidad: Granularidad): string {
  const p = partes(clave);
  if (granularidad === 'hora') return `${horaTexto(p.hora ?? 0)} – ${horaTexto(((p.hora ?? 0) + 1) % 24)}`;
  if (granularidad === 'mes') return `${MESES[p.mes - 1]} de ${p.anio}`;
  return `${DIAS[p.diaSemana]} ${p.numero} de ${MESES[p.mes - 1]} de ${p.anio}`;
}

// Descripción del periodo mostrado, para el encabezado de la página.
export function textoPeriodo(resumen: Pick<ResumenDashboard, 'periodo' | 'desde' | 'hasta'>): string {
  const { periodo, desde, hasta } = resumen;
  switch (periodo) {
    case 'dia':
      return `Hoy, ${formatearFechaCalendario(desde)}`;
    case 'semana':
      return `Semana del ${formatearFechaCalendario(desde)} al ${formatearFechaCalendario(hasta)}`;
    case 'mes': {
      const p = partes(desde);
      return `${MESES[p.mes - 1]} de ${p.anio}`.replace(/^./, (letra) => letra.toUpperCase());
    }
    case 'anio':
      return `Año ${partes(desde).anio}`;
    case 'rango':
      return `Del ${formatearFechaCalendario(desde)} al ${formatearFechaCalendario(hasta)}`;
  }
}

export const TEXTO_GRANULARIDAD: Readonly<Record<Granularidad, string>> = {
  hora: 'por hora',
  dia: 'por día',
  mes: 'por mes',
};
