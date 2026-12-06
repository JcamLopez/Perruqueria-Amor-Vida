import { diaAFecha, diaDeNegocio } from './promociones.js';

// Reglas puras de las alertas de inventario (sin acceso a la base de datos).

export const DIAS_POR_VENCER = 30;
const MILISEGUNDOS_POR_DIA = 24 * 60 * 60 * 1000;

// Fechas de calendario guardadas como medianoche UTC: hoy en Colombia y el último día que se avisa.
export function limitesVencimiento(instante: Date = new Date()): { hoy: Date; limite: Date } {
  const hoy = diaAFecha(diaDeNegocio(instante));
  return { hoy, limite: new Date(hoy.getTime() + DIAS_POR_VENCER * MILISEGUNDOS_POR_DIA) };
}

export interface DatosAlerta {
  stockActual: number;
  stockMinimo: number;
  fechaVencimiento: Date | null;
}

export function calcularAlertas(producto: DatosAlerta, instante: Date = new Date()) {
  const { hoy, limite } = limitesVencimiento(instante);
  const vence = producto.fechaVencimiento;
  return {
    sinStock: producto.stockActual === 0,
    stockBajo: producto.stockActual <= producto.stockMinimo,
    // El día de vencimiento todavía cuenta como "próximo a vencer".
    proximoAVencer: vence !== null && vence >= hoy && vence <= limite,
    vencido: vence !== null && vence < hoy,
  };
}
