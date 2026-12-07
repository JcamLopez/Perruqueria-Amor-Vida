import { Prisma, type AlcanceFidelizacion, type Periodicidad, type TipoItemVenta, type TipoMetaFidelizacion } from '@prisma/client';
import { finDeDiaNegocio, inicioDeDiaNegocio } from './ordenes.js';
import { diaDeNegocio, estadoVigencia, fechaADia } from './promociones.js';

// Reglas puras del motor de fidelización (sin acceso a la base de datos).
// Se reutilizan en el consultor público por documento (RF-20).

export type EstadoCampana = 'ACTIVA' | 'PAUSADA' | 'PROGRAMADA' | 'FINALIZADA';
export type EstadoProgreso = 'EN_PROGRESO' | 'META_ALCANZADA' | 'REDIMIDO';

export interface CampanaEvaluable {
  tipoMeta: TipoMetaFidelizacion;
  valorMeta: Prisma.Decimal;
  periodicidad: Periodicidad;
  // Días de calendario guardados como medianoche UTC.
  fechaInicio: Date | null;
  fechaFin: Date | null;
  alcance: AlcanceFidelizacion;
  activo: boolean;
  creadoEn: Date;
}

// Pausada = inactiva. Finalizada = rango o vigencia ya vencidos. Programada = aún no empieza.
export function estadoCampana(campana: Pick<CampanaEvaluable, 'activo' | 'fechaInicio' | 'fechaFin'>, instante: Date = new Date()): EstadoCampana {
  if (!campana.activo) return 'PAUSADA';
  switch (estadoVigencia(campana, instante)) {
    case 'PROGRAMADA':
      return 'PROGRAMADA';
    case 'VENCIDA':
      return 'FINALIZADA';
    case 'VIGENTE':
      return 'ACTIVA';
  }
}

export function estaVigenteCampana(campana: Pick<CampanaEvaluable, 'activo' | 'fechaInicio' | 'fechaFin'>, instante: Date = new Date()): boolean {
  return estadoCampana(campana, instante) === 'ACTIVA';
}

// --- Calendario (días "AAAA-MM-DD" en la zona horaria del negocio) ---

const MILISEGUNDOS_POR_DIA = 24 * 60 * 60 * 1000;

export function sumarDias(dia: string, dias: number): string {
  return fechaADia(new Date(new Date(`${dia}T00:00:00.000Z`).getTime() + dias * MILISEGUNDOS_POR_DIA));
}

// Semana ISO (lunes a domingo): devuelve su lunes, su domingo y su clave "AAAA-Www".
export function semanaDe(dia: string): { lunes: string; domingo: string; clave: string } {
  const fecha = new Date(`${dia}T00:00:00.000Z`);
  const lunes = sumarDias(dia, -((fecha.getUTCDay() + 6) % 7));
  // El año y el número de la semana los define su jueves.
  const jueves = new Date(`${sumarDias(lunes, 3)}T00:00:00.000Z`);
  const anio = jueves.getUTCFullYear();
  const primero = new Date(Date.UTC(anio, 0, 1));
  const numero = Math.floor((jueves.getTime() - primero.getTime()) / MILISEGUNDOS_POR_DIA / 7) + 1;
  return { lunes, domingo: sumarDias(lunes, 6), clave: `${anio}-W${String(numero).padStart(2, '0')}` };
}

export interface VentanaPeriodo {
  desde: Date;
  hasta: Date;
  // null en el histórico: allí la clave la define el ciclo (CICLO-n).
  periodoClave: string | null;
}

// Ventana del periodo vigente de la campaña en el instante dado, recortada a su propia vigencia.
export function ventanaDelPeriodo(campana: CampanaEvaluable, instante: Date = new Date()): VentanaPeriodo {
  const hoy = diaDeNegocio(instante);
  const [anio = '', mes = ''] = hoy.split('-');
  let primero = hoy;
  let ultimo = hoy;
  let periodoClave: string | null = hoy;

  switch (campana.periodicidad) {
    case 'DIA':
      break;
    case 'SEMANA': {
      const semana = semanaDe(hoy);
      primero = semana.lunes;
      ultimo = semana.domingo;
      periodoClave = semana.clave;
      break;
    }
    case 'MES': {
      primero = `${anio}-${mes}-01`;
      ultimo = `${anio}-${mes}-${String(new Date(Date.UTC(Number(anio), Number(mes), 0)).getUTCDate()).padStart(2, '0')}`;
      periodoClave = `${anio}-${mes}`;
      break;
    }
    case 'ANIO':
      primero = `${anio}-01-01`;
      ultimo = `${anio}-12-31`;
      periodoClave = anio;
      break;
    case 'RANGO':
      primero = campana.fechaInicio ? fechaADia(campana.fechaInicio) : hoy;
      ultimo = campana.fechaFin ? fechaADia(campana.fechaFin) : hoy;
      periodoClave = 'RANGO';
      break;
    case 'HISTORICO':
      periodoClave = null;
      break;
  }

  let desde = inicioDeDiaNegocio(primero);
  let hasta = finDeDiaNegocio(ultimo);
  if (campana.periodicidad === 'HISTORICO') {
    // Cuenta desde el inicio de la campaña, o desde su creación si no tiene fecha de inicio.
    desde = campana.fechaInicio ? inicioDeDiaNegocio(fechaADia(campana.fechaInicio)) : campana.creadoEn;
    hasta = campana.fechaFin ? finDeDiaNegocio(fechaADia(campana.fechaFin)) : finDeDiaNegocio(hoy);
  } else if (campana.periodicidad !== 'RANGO') {
    if (campana.fechaInicio) {
      const inicio = inicioDeDiaNegocio(fechaADia(campana.fechaInicio));
      if (inicio > desde) desde = inicio;
    }
    if (campana.fechaFin) {
      const fin = finDeDiaNegocio(fechaADia(campana.fechaFin));
      if (fin < hasta) hasta = fin;
    }
  }
  return { desde, hasta, periodoClave };
}

// --- Acumulado y progreso ---

export interface LineaContable {
  ventaId: number;
  tipoItem: TipoItemVenta;
  // Valor neto de la línea (ya con descuentos).
  subtotal: Prisma.Decimal;
}

export function tiposDelAlcance(alcance: AlcanceFidelizacion): TipoItemVenta[] {
  switch (alcance) {
    case 'TODO':
      return ['SERVICIO', 'PAQUETE', 'PRODUCTO'];
    case 'SERVICIOS':
      return ['SERVICIO', 'PAQUETE'];
    case 'PRODUCTOS':
      return ['PRODUCTO'];
  }
}

// Monto: suma de las líneas del alcance. Cantidad: ventas con al menos una línea del alcance.
export function calcularAcumulado(
  lineas: readonly LineaContable[],
  tipoMeta: TipoMetaFidelizacion,
  alcance: AlcanceFidelizacion,
): Prisma.Decimal {
  const tipos = tiposDelAlcance(alcance);
  const delAlcance = lineas.filter((linea) => tipos.includes(linea.tipoItem));
  if (tipoMeta === 'CANTIDAD_COMPRAS') {
    return new Prisma.Decimal(new Set(delAlcance.map((linea) => linea.ventaId)).size);
  }
  return delAlcance.reduce((suma, linea) => suma.plus(linea.subtotal), new Prisma.Decimal(0));
}

export interface ProgresoCalculado {
  acumulado: number;
  meta: number;
  faltante: number;
  porcentaje: number;
  estado: EstadoProgreso;
  // Clave con la que se registra la redención de este premio.
  periodoClave: string;
  // Premios ganados y aún sin entregar (solo el histórico puede tener más de uno).
  premiosPendientes: number;
  premiosEntregados: number;
}

// `redimidos`: en periodos fijos, redenciones de la clave actual; en histórico, todas las del ciclo previo.
export function calcularProgreso(entrada: {
  periodicidad: Periodicidad;
  periodoClave: string | null;
  valorMeta: Prisma.Decimal;
  acumulado: Prisma.Decimal;
  redimidos: number;
}): ProgresoCalculado {
  const { valorMeta: meta, acumulado, redimidos } = entrada;
  const historico = entrada.periodicidad === 'HISTORICO';
  const cero = new Prisma.Decimal(0);

  // En el histórico cada meta completa gana un premio; lo mostrado es el avance hacia el siguiente.
  const ganados = historico ? acumulado.dividedToIntegerBy(meta).toNumber() : acumulado.gte(meta) ? 1 : 0;
  const pendientes = Math.max(ganados - redimidos, 0);
  const visible = historico ? Prisma.Decimal.max(acumulado.minus(meta.times(redimidos)), cero) : acumulado;
  const porcentaje = Math.min(100, visible.times(100).dividedToIntegerBy(meta).toNumber());

  const estado: EstadoProgreso =
    pendientes > 0 ? 'META_ALCANZADA' : !historico && redimidos > 0 ? 'REDIMIDO' : 'EN_PROGRESO';
  return {
    acumulado: visible.toNumber(),
    meta: meta.toNumber(),
    faltante: Prisma.Decimal.max(meta.minus(visible), cero).toNumber(),
    porcentaje,
    estado,
    periodoClave: historico ? `CICLO-${redimidos + 1}` : (entrada.periodoClave ?? 'RANGO'),
    premiosPendientes: pendientes,
    premiosEntregados: redimidos,
  };
}
