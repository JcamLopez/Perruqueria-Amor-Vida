import { Prisma, type AplicaA, type TipoDescuento, type TipoItemVenta } from '@prisma/client';

// Reglas puras de vigencia y cálculo de promociones (sin acceso a la base de datos).

// Las vigencias son días de calendario en la zona horaria del negocio, con inicio y fin incluidos.
export const ZONA_HORARIA_NEGOCIO = 'America/Bogota';

export type EstadoVigencia = 'VIGENTE' | 'PROGRAMADA' | 'VENCIDA';

export interface Vigencia {
  // Días de calendario guardados como medianoche UTC; null = sin límite.
  fechaInicio: Date | null;
  fechaFin: Date | null;
}

export interface AlcancePromocion {
  aplicaA: AplicaA;
  referenciaId: number | null;
}

export interface BeneficioPromocion {
  tipoDescuento: TipoDescuento;
  valor: Prisma.Decimal;
}

export type PromocionEvaluable = Vigencia & AlcancePromocion & BeneficioPromocion & { activo: boolean };

export interface ItemEvaluable {
  tipo: TipoItemVenta;
  id: number;
  activo: boolean;
}

export interface ResultadoDescuento {
  subtotal: Prisma.Decimal;
  descuento: Prisma.Decimal;
  total: Prisma.Decimal;
}

const formatoDiaNegocio = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_HORARIA_NEGOCIO,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// Día de calendario "AAAA-MM-DD" que es en el negocio en el instante indicado.
export function diaDeNegocio(instante: Date = new Date()): string {
  return formatoDiaNegocio.format(instante);
}

export function diaAFecha(dia: string): Date {
  return new Date(`${dia}T00:00:00.000Z`);
}

export function fechaADia(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

// Estado temporal de la promoción, independiente de si está activa.
export function estadoVigencia(vigencia: Vigencia, instante: Date = new Date()): EstadoVigencia {
  const hoy = diaDeNegocio(instante);
  if (vigencia.fechaInicio && fechaADia(vigencia.fechaInicio) > hoy) {
    return 'PROGRAMADA';
  }
  if (vigencia.fechaFin && fechaADia(vigencia.fechaFin) < hoy) {
    return 'VENCIDA';
  }
  return 'VIGENTE';
}

export function estaVigente(promocion: Vigencia & { activo: boolean }, instante: Date = new Date()): boolean {
  return promocion.activo && estadoVigencia(promocion, instante) === 'VIGENTE';
}

export function cubreItem(alcance: AlcancePromocion, item: Pick<ItemEvaluable, 'tipo' | 'id'>): boolean {
  return alcance.aplicaA === 'GENERAL' || (alcance.aplicaA === item.tipo && alcance.referenciaId === item.id);
}

// Una promoción se puede aplicar si está vigente, cubre el ítem y el ítem sigue activo.
export function esAplicable(promocion: PromocionEvaluable, item: ItemEvaluable, instante: Date = new Date()): boolean {
  return item.activo && cubreItem(promocion, item) && estaVigente(promocion, instante);
}

// Texto que se congela en la orden o la venta para saber qué promoción se aplicó.
export function textoPromocion(promocion: BeneficioPromocion & { nombre: string }): string {
  const beneficio =
    promocion.tipoDescuento === 'DOS_POR_UNO'
      ? '2x1'
      : promocion.tipoDescuento === 'PORCENTAJE'
        ? `${promocion.valor.toNumber()} %`
        : `precio fijo ${promocion.valor.toNumber()}`;
  return `${promocion.nombre} (${beneficio})`;
}

function calcularMontoDescuento(
  beneficio: BeneficioPromocion,
  precioUnitario: Prisma.Decimal,
  cantidad: number,
): Prisma.Decimal {
  switch (beneficio.tipoDescuento) {
    case 'PORCENTAJE':
      return precioUnitario.times(cantidad).times(beneficio.valor).dividedBy(100);
    case 'PRECIO_FIJO':
      // El precio promocional es por unidad y nunca sube el precio original.
      return Prisma.Decimal.max(precioUnitario.minus(beneficio.valor), 0).times(cantidad);
    case 'DOS_POR_UNO':
      // Por cada par del mismo ítem se paga uno.
      return precioUnitario.times(Math.floor(cantidad / 2));
  }
}

// Calcula el resultado de aplicar el beneficio a `cantidad` unidades de un mismo ítem.
// No verifica vigencia ni alcance: para eso está esAplicable().
export function calcularDescuento(
  beneficio: BeneficioPromocion,
  precioUnitario: Prisma.Decimal,
  cantidad = 1,
): ResultadoDescuento {
  if (!Number.isInteger(cantidad) || cantidad < 1) {
    throw new RangeError('La cantidad debe ser un entero mayor que cero');
  }
  const subtotal = precioUnitario.times(cantidad);
  const bruto = calcularMontoDescuento(beneficio, precioUnitario, cantidad).toDecimalPlaces(
    2,
    Prisma.Decimal.ROUND_HALF_UP,
  );
  const descuento = Prisma.Decimal.min(bruto, subtotal);
  return { subtotal, descuento, total: subtotal.minus(descuento) };
}

// La promoción que más rebaja una unidad; si ninguna rebaja el precio (2x1), la primera que lo cubre.
// `vigentes` ya viene filtrado por vigencia.
export function mejorPromocionDeItem(
  vigentes: ReadonlyArray<PromocionEvaluable & { nombre: string }>,
  tipo: ItemEvaluable['tipo'],
  id: number,
  precio: Prisma.Decimal,
) {
  let mejor: { promocion: (typeof vigentes)[number]; total: Prisma.Decimal } | null = null;
  for (const promocion of vigentes) {
    if (!cubreItem(promocion, { tipo, id })) continue;
    const { total } = calcularDescuento(promocion, precio, 1);
    if (!mejor || total.lessThan(mejor.total)) mejor = { promocion, total };
  }
  if (!mejor) return null;
  return {
    nombre: mejor.promocion.nombre,
    tipoDescuento: mejor.promocion.tipoDescuento,
    precioPromocional: mejor.total.lessThan(precio) ? mejor.total.toNumber() : null,
  };
}
