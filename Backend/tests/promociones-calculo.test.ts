import { Prisma, type TipoDescuento } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  calcularDescuento,
  cubreItem,
  diaAFecha,
  diaDeNegocio,
  esAplicable,
  estadoVigencia,
  estaVigente,
  type PromocionEvaluable,
} from '../src/utils/promociones.js';

const decimal = (valor: string | number) => new Prisma.Decimal(valor);

function calcular(tipoDescuento: TipoDescuento, valor: number, precio: string, cantidad = 1) {
  const resultado = calcularDescuento({ tipoDescuento, valor: decimal(valor) }, decimal(precio), cantidad);
  return [resultado.subtotal.toNumber(), resultado.descuento.toNumber(), resultado.total.toNumber()];
}

describe('Vigencia en la zona horaria del negocio', () => {
  const rango = { fechaInicio: diaAFecha('2026-12-05'), fechaFin: diaAFecha('2026-12-10') };

  it('usa el día de Colombia y no el de UTC', () => {
    expect(diaDeNegocio(new Date('2026-12-11T04:59:00Z'))).toBe('2026-12-10');
    expect(diaDeNegocio(new Date('2026-12-11T05:00:00Z'))).toBe('2026-12-11');
  });

  it('incluye completos el día de inicio y el de fin', () => {
    expect(estadoVigencia(rango, new Date('2026-12-05T04:59:00Z'))).toBe('PROGRAMADA');
    expect(estadoVigencia(rango, new Date('2026-12-05T05:00:00Z'))).toBe('VIGENTE');
    expect(estadoVigencia(rango, new Date('2026-12-11T04:59:00Z'))).toBe('VIGENTE');
    expect(estadoVigencia(rango, new Date('2026-12-11T05:00:00Z'))).toBe('VENCIDA');
  });

  it('trata las fechas vacías como sin límite', () => {
    const ahora = new Date('2026-12-07T12:00:00Z');
    expect(estadoVigencia({ fechaInicio: null, fechaFin: null }, ahora)).toBe('VIGENTE');
    expect(estadoVigencia({ fechaInicio: diaAFecha('2027-01-01'), fechaFin: null }, ahora)).toBe('PROGRAMADA');
    expect(estadoVigencia({ fechaInicio: null, fechaFin: diaAFecha('2026-01-01') }, ahora)).toBe('VENCIDA');
  });

  it('una promoción inactiva nunca está vigente', () => {
    const ahora = new Date('2026-12-07T12:00:00Z');
    expect(estaVigente({ ...rango, activo: true }, ahora)).toBe(true);
    expect(estaVigente({ ...rango, activo: false }, ahora)).toBe(false);
  });
});

describe('Alcance y aplicabilidad', () => {
  const promocion: PromocionEvaluable = {
    activo: true,
    aplicaA: 'SERVICIO',
    referenciaId: 7,
    tipoDescuento: 'PORCENTAJE',
    valor: decimal(10),
    fechaInicio: null,
    fechaFin: null,
  };

  it('solo cubre el ítem del mismo tipo e identificador', () => {
    expect(cubreItem(promocion, { tipo: 'SERVICIO', id: 7 })).toBe(true);
    expect(cubreItem(promocion, { tipo: 'SERVICIO', id: 8 })).toBe(false);
    expect(cubreItem(promocion, { tipo: 'PAQUETE', id: 7 })).toBe(false);
    expect(cubreItem({ aplicaA: 'GENERAL', referenciaId: null }, { tipo: 'PRODUCTO', id: 99 })).toBe(true);
  });

  it('exige que el ítem esté activo', () => {
    expect(esAplicable(promocion, { tipo: 'SERVICIO', id: 7, activo: true })).toBe(true);
    expect(esAplicable(promocion, { tipo: 'SERVICIO', id: 7, activo: false })).toBe(false);
  });
});

describe('Cálculo del descuento', () => {
  it('porcentaje: redondea a 2 decimales y permite el 100 %', () => {
    expect(calcular('PORCENTAJE', 20, '35000')).toEqual([35000, 7000, 28000]);
    expect(calcular('PORCENTAJE', 33.33, '10000.10')).toEqual([10000.1, 3333.03, 6667.07]);
    expect(calcular('PORCENTAJE', 100, '12000', 2)).toEqual([24000, 24000, 0]);
  });

  it('precio fijo: es por unidad y nunca sube el precio', () => {
    expect(calcular('PRECIO_FIJO', 25000, '30000', 3)).toEqual([90000, 15000, 75000]);
    expect(calcular('PRECIO_FIJO', 40000, '30000')).toEqual([30000, 0, 30000]);
  });

  it('2x1: paga uno por cada par', () => {
    expect(calcular('DOS_POR_UNO', 0, '10000', 1)).toEqual([10000, 0, 10000]);
    expect(calcular('DOS_POR_UNO', 0, '10000', 2)).toEqual([20000, 10000, 10000]);
    expect(calcular('DOS_POR_UNO', 0, '10000', 5)).toEqual([50000, 20000, 30000]);
  });

  it('rechaza cantidades inválidas', () => {
    expect(() => calcular('PORCENTAJE', 10, '1000', 0)).toThrow(RangeError);
    expect(() => calcular('PORCENTAJE', 10, '1000', 1.5)).toThrow(RangeError);
  });
});
