import { Prisma, type MetodoPago } from '@prisma/client';

// Reglas puras de las ventas (sin acceso a la base de datos).

export interface LineaVentaMonetaria {
  precioUnitario: Prisma.Decimal;
  cantidad: number;
  descuentoAplicado: Prisma.Decimal;
}

// En la venta: subtotal = valor bruto, total = subtotal - descuentos.
export function calcularTotalesVenta(lineas: readonly LineaVentaMonetaria[]) {
  const cero = new Prisma.Decimal(0);
  return lineas.reduce(
    (acumulado, linea) => {
      const bruto = linea.precioUnitario.times(linea.cantidad);
      return {
        subtotal: acumulado.subtotal.plus(bruto),
        descuentoTotal: acumulado.descuentoTotal.plus(linea.descuentoAplicado),
        total: acumulado.total.plus(bruto.minus(linea.descuentoAplicado)),
      };
    },
    { subtotal: cero, descuentoTotal: cero, total: cero },
  );
}

export const ETIQUETAS_METODO_PAGO: Readonly<Record<MetodoPago, string>> = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
  TARJETA: 'Tarjeta',
  OTRO: 'Otro',
};

// "12", "#12" o "N.º 000012" identifican la venta 12. Devuelve null si el texto no es un número de venta.
export function leerNumeroVenta(texto: string): number | null {
  const coincidencia = /^(?:#|n\.?[º°o]\.?)?\s*(\d{1,9})$/i.exec(texto.trim());
  if (!coincidencia) return null;
  const numero = Number(coincidencia[1]);
  return numero > 0 ? numero : null;
}
