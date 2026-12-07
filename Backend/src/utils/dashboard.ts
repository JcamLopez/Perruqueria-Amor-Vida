import { sumarDias, semanaDe } from './fidelizacion.js';
import { finDeDiaNegocio, inicioDeDiaNegocio } from './ordenes.js';
import { diaDeNegocio } from './promociones.js';

// Reglas puras del dashboard: periodos y agrupación en hora de Colombia (UTC-5 fijo).

export type PeriodoDashboard = 'dia' | 'semana' | 'mes' | 'anio' | 'rango';
export type Granularidad = 'hora' | 'dia' | 'mes';

// Un rango personalizado de hasta 5 años (con un día de margen por el año bisiesto).
export const RANGO_MAXIMO_DIAS = 5 * 365 + 1;
// Hasta este número de días el rango se agrupa por día; más largo, por mes.
export const RANGO_CORTO_DIAS = 62;

const MILISEGUNDOS_POR_DIA = 24 * 60 * 60 * 1000;
const DESFASE_COLOMBIA_MS = 5 * 60 * 60 * 1000;

export interface VentanaDashboard {
  periodo: PeriodoDashboard;
  // Instantes que delimitan las ventas del periodo (ambos incluidos).
  desde: Date;
  hasta: Date;
  // Días de calendario "AAAA-MM-DD" del primer y último día.
  desdeDia: string;
  hastaDia: string;
  granularidad: Granularidad;
}

export function diasEntre(desdeDia: string, hastaDia: string): number {
  const diferencia = new Date(`${hastaDia}T00:00:00.000Z`).getTime() - new Date(`${desdeDia}T00:00:00.000Z`).getTime();
  return Math.round(diferencia / MILISEGUNDOS_POR_DIA) + 1;
}

function ultimoDiaDelMes(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

function construirVentana(
  periodo: PeriodoDashboard,
  desdeDia: string,
  hastaDia: string,
  granularidad: Granularidad,
): VentanaDashboard {
  return {
    periodo,
    desde: inicioDeDiaNegocio(desdeDia),
    hasta: finDeDiaNegocio(hastaDia),
    desdeDia,
    hastaDia,
    granularidad,
  };
}

export function ventanaDashboard(
  periodo: PeriodoDashboard,
  instante: Date = new Date(),
  rango?: { desde: string; hasta: string },
): VentanaDashboard {
  const hoy = diaDeNegocio(instante);
  const [anio = 0, mes = 0] = hoy.split('-').map(Number);
  switch (periodo) {
    case 'dia':
      return construirVentana('dia', hoy, hoy, 'hora');
    case 'semana': {
      const { lunes, domingo } = semanaDe(hoy);
      return construirVentana('semana', lunes, domingo, 'dia');
    }
    case 'mes': {
      const prefijo = hoy.slice(0, 7);
      return construirVentana('mes', `${prefijo}-01`, `${prefijo}-${ultimoDiaDelMes(anio, mes)}`, 'dia');
    }
    case 'anio':
      return construirVentana('anio', `${anio}-01-01`, `${anio}-12-31`, 'mes');
    case 'rango': {
      if (!rango) {
        throw new Error('El rango necesita sus fechas');
      }
      const granularidad = diasEntre(rango.desde, rango.hasta) <= RANGO_CORTO_DIAS ? 'dia' : 'mes';
      return construirVentana('rango', rango.desde, rango.hasta, granularidad);
    }
  }
}

// Fecha y hora de pared en Colombia, en formato ISO sin zona: "AAAA-MM-DDTHH:mm:ss.sss".
function paredColombia(instante: Date): string {
  return new Date(instante.getTime() - DESFASE_COLOMBIA_MS).toISOString();
}

// Clave del punto de la serie al que pertenece un instante: "AAAA-MM-DDTHH", "AAAA-MM-DD" o "AAAA-MM".
export function clavePunto(instante: Date, granularidad: Granularidad): string {
  const pared = paredColombia(instante);
  if (granularidad === 'hora') return pared.slice(0, 13);
  if (granularidad === 'dia') return pared.slice(0, 10);
  return pared.slice(0, 7);
}

// Todas las claves del periodo, también las que no tuvieron ventas (para que el gráfico no tenga huecos).
export function clavesDelPeriodo(ventana: VentanaDashboard): string[] {
  const { granularidad, desdeDia, hastaDia } = ventana;
  if (granularidad === 'hora') {
    return Array.from({ length: 24 }, (_, hora) => `${desdeDia}T${String(hora).padStart(2, '0')}`);
  }
  if (granularidad === 'dia') {
    return Array.from({ length: diasEntre(desdeDia, hastaDia) }, (_, indice) => sumarDias(desdeDia, indice));
  }
  const claves: string[] = [];
  let [anio = 0, mes = 0] = desdeDia.split('-').map(Number);
  const [anioFin = 0, mesFin = 0] = hastaDia.split('-').map(Number);
  while (anio < anioFin || (anio === anioFin && mes <= mesFin)) {
    claves.push(`${anio}-${String(mes).padStart(2, '0')}`);
    mes += 1;
    if (mes > 12) {
      mes = 1;
      anio += 1;
    }
  }
  return claves;
}
