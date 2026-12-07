import { Prisma } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  calcularTotales,
  detectarCobrosDuplicados,
  esEditable,
  finDeDiaNegocio,
  inicioDeDiaNegocio,
  puedeTransicionar,
  type LineaRevisable,
} from '../src/utils/ordenes.js';

const ESTADOS = ['PENDIENTE', 'EN_PROCESO', 'FINALIZADO', 'CANCELADO'] as const;

describe('Máquina de estados', () => {
  it('solo permite las transiciones definidas', () => {
    const permitidas = ESTADOS.flatMap((desde) =>
      ESTADOS.filter((hacia) => puedeTransicionar(desde, hacia)).map((hacia) => `${desde}>${hacia}`),
    );
    expect(permitidas).toEqual([
      'PENDIENTE>EN_PROCESO',
      'PENDIENTE>CANCELADO',
      'EN_PROCESO>FINALIZADO',
      'EN_PROCESO>CANCELADO',
    ]);
    expect(ESTADOS.filter(esEditable)).toEqual(['PENDIENTE', 'EN_PROCESO']);
  });
});

describe('Cobros duplicados', () => {
  const bano = { id: 1, nombre: 'Baño' };
  const unas = { id: 2, nombre: 'Uñas' };
  const suelto = (s: { id: number; nombre: string }): LineaRevisable => ({ tipo: 'SERVICIO', ...s, servicios: [] });
  const paquete = (id: number, nombre: string, servicios: Array<typeof bano>): LineaRevisable => ({
    tipo: 'PAQUETE',
    id,
    nombre,
    servicios,
  });

  it('acepta ítems sin solapamiento, aunque compartan número de id', () => {
    expect(detectarCobrosDuplicados([suelto(unas), paquete(2, 'Básico', [bano])])).toEqual([]);
  });

  it('detecta servicio incluido (en cualquier orden), paquetes solapados e ítems repetidos', () => {
    expect(detectarCobrosDuplicados([suelto(bano), paquete(9, 'Todo', [bano, unas])])[0]).toContain('ya está incluido');
    expect(detectarCobrosDuplicados([paquete(9, 'Todo', [bano]), paquete(8, 'Spa', [bano])])[0]).toContain('ambos');
    expect(detectarCobrosDuplicados([suelto(bano), suelto(bano)])[0]).toContain('repetido');
  });
});

describe('Totales y días de negocio', () => {
  it('suma cantidades y descuentos con precisión decimal', () => {
    const linea = (precio: string, cantidad: number, descuento: string) => ({
      precioAplicado: new Prisma.Decimal(precio),
      cantidad,
      descuentoAplicado: new Prisma.Decimal(descuento),
    });
    const totales = calcularTotales([linea('0.10', 3, '0'), linea('10000.20', 2, '10000.20')]);
    expect(totales.subtotal.toNumber()).toBe(20000.7);
    expect(totales.descuento.toNumber()).toBe(10000.2);
    expect(totales.total.toNumber()).toBe(10000.5);
  });

  it('delimita el día en hora de Colombia', () => {
    expect(inicioDeDiaNegocio('2026-12-05').toISOString()).toBe('2026-12-05T05:00:00.000Z');
    expect(finDeDiaNegocio('2026-12-05').toISOString()).toBe('2026-12-06T04:59:59.999Z');
  });
});
