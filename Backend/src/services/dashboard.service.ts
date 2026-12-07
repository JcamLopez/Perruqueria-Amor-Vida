import { Prisma, type MetodoPago, type TipoItemVenta } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import type { ResumenQuery } from '../schemas/dashboard.schema.js';
import { clavePunto, clavesDelPeriodo, ventanaDashboard } from '../utils/dashboard.js';
import { limitesVencimiento } from '../utils/inventario.js';
import { fechaADia } from '../utils/promociones.js';
import { mapearProductoAlerta } from './mapeos.js';

const CERO = new Prisma.Decimal(0);
const TOP_RANKING = 5;
const MAXIMO_ALERTAS_LISTADAS = 10;
const ES_SERVICIO: readonly TipoItemVenta[] = ['SERVICIO', 'PAQUETE'];

interface AcumuladoItem {
  tipo: TipoItemVenta;
  id: number;
  nombre: string;
  cantidad: number;
  ingresos: Prisma.Decimal;
}

function aPorcentaje(parte: Prisma.Decimal, total: Prisma.Decimal): number {
  return total.isZero() ? 0 : parte.div(total).times(100).toDecimalPlaces(1).toNumber();
}

function topDe(items: Map<string, AcumuladoItem>) {
  return [...items.values()]
    .sort((a, b) => b.cantidad - a.cantidad || b.ingresos.comparedTo(a.ingresos) || a.nombre.localeCompare(b.nombre))
    .slice(0, TOP_RANKING)
    .map((item) => ({
      tipo: item.tipo,
      id: item.id,
      nombre: item.nombre,
      cantidad: item.cantidad,
      ingresos: item.ingresos.toNumber(),
    }));
}

function acumular(items: Map<string, AcumuladoItem>, linea: Omit<AcumuladoItem, 'ingresos'> & { subtotal: Prisma.Decimal }) {
  const clave = `${linea.tipo}:${linea.id}`;
  const actual = items.get(clave);
  if (actual) {
    actual.cantidad += linea.cantidad;
    actual.ingresos = actual.ingresos.plus(linea.subtotal);
    // La descripción congelada más reciente es la que se muestra.
    actual.nombre = linea.nombre;
  } else {
    items.set(clave, { ...linea, ingresos: linea.subtotal });
  }
}

export async function obtenerResumen(consulta: ResumenQuery, instante: Date = new Date()) {
  const rango = consulta.desde && consulta.hasta ? { desde: consulta.desde, hasta: consulta.hasta } : undefined;
  const ventana = ventanaDashboard(consulta.periodo, instante, rango);

  const ventas = await prisma.venta.findMany({
    where: { fechaVenta: { gte: ventana.desde, lte: ventana.hasta } },
    orderBy: [{ fechaVenta: 'asc' }, { id: 'asc' }],
    select: {
      fechaVenta: true,
      total: true,
      metodoPago: true,
      detalles: {
        select: { tipoItem: true, referenciaId: true, descripcionHistorica: true, cantidad: true, subtotal: true },
      },
    },
  });

  const serie = new Map(clavesDelPeriodo(ventana).map((clave) => [clave, { servicios: CERO, productos: CERO }]));
  const metodos = new Map<MetodoPago, { total: Prisma.Decimal; ventas: number }>();
  const servicios = new Map<string, AcumuladoItem>();
  const productos = new Map<string, AcumuladoItem>();
  let totalVendido = CERO;
  let ingresosServicios = CERO;
  let ingresosProductos = CERO;
  let serviciosRealizados = 0;

  for (const venta of ventas) {
    totalVendido = totalVendido.plus(venta.total);
    const metodo = metodos.get(venta.metodoPago) ?? { total: CERO, ventas: 0 };
    metodos.set(venta.metodoPago, { total: metodo.total.plus(venta.total), ventas: metodo.ventas + 1 });

    const punto = serie.get(clavePunto(venta.fechaVenta, ventana.granularidad));
    for (const detalle of venta.detalles) {
      const esServicio = ES_SERVICIO.includes(detalle.tipoItem);
      const item = {
        tipo: detalle.tipoItem,
        id: detalle.referenciaId,
        nombre: detalle.descripcionHistorica,
        cantidad: detalle.cantidad,
        subtotal: detalle.subtotal,
      };
      if (esServicio) {
        ingresosServicios = ingresosServicios.plus(detalle.subtotal);
        serviciosRealizados += detalle.cantidad;
        acumular(servicios, item);
        if (punto) punto.servicios = punto.servicios.plus(detalle.subtotal);
      } else {
        ingresosProductos = ingresosProductos.plus(detalle.subtotal);
        acumular(productos, item);
        if (punto) punto.productos = punto.productos.plus(detalle.subtotal);
      }
    }
  }

  const cantidadVentas = ventas.length;
  const ingresosPorTipo = ingresosServicios.plus(ingresosProductos);
  return {
    periodo: ventana.periodo,
    desde: ventana.desdeDia,
    hasta: ventana.hastaDia,
    granularidad: ventana.granularidad,
    kpis: {
      totalVendido: totalVendido.toNumber(),
      cantidadVentas,
      ticketPromedio: cantidadVentas === 0 ? 0 : totalVendido.div(cantidadVentas).toDecimalPlaces(2).toNumber(),
      serviciosRealizados,
      ingresosServicios: ingresosServicios.toNumber(),
      ingresosProductos: ingresosProductos.toNumber(),
    },
    composicion: {
      servicios: { total: ingresosServicios.toNumber(), porcentaje: aPorcentaje(ingresosServicios, ingresosPorTipo) },
      productos: { total: ingresosProductos.toNumber(), porcentaje: aPorcentaje(ingresosProductos, ingresosPorTipo) },
    },
    metodosPago: [...metodos.entries()]
      .sort(([, a], [, b]) => b.total.comparedTo(a.total))
      .map(([metodo, datos]) => ({
        metodo,
        total: datos.total.toNumber(),
        ventas: datos.ventas,
        porcentaje: aPorcentaje(datos.total, totalVendido),
      })),
    serie: [...serie.entries()].map(([clave, punto]) => ({
      clave,
      servicios: punto.servicios.toNumber(),
      productos: punto.productos.toNumber(),
      total: punto.servicios.plus(punto.productos).toNumber(),
    })),
    topServicios: topDe(servicios),
    topProductos: topDe(productos),
  };
}

// Estado actual del inventario (no depende del periodo). Solo cuenta productos activos.
export async function obtenerAlertasInventario(instante: Date = new Date()) {
  const { hoy, limite } = limitesVencimiento(instante);
  const filtros: Record<'sinStock' | 'stockBajo' | 'proximosAVencer' | 'vencidos', Prisma.ProductoWhereInput> = {
    sinStock: { activo: true, stockActual: 0 },
    stockBajo: { activo: true, stockActual: { lte: prisma.producto.fields.stockMinimo } },
    proximosAVencer: { activo: true, fechaVencimiento: { gte: hoy, lte: limite } },
    vencidos: { activo: true, fechaVencimiento: { lt: hoy } },
  };
  const orden: Record<keyof typeof filtros, Prisma.ProductoOrderByWithRelationInput[]> = {
    sinStock: [{ nombre: 'asc' }],
    stockBajo: [{ stockActual: 'asc' }, { nombre: 'asc' }],
    proximosAVencer: [{ fechaVencimiento: 'asc' }, { nombre: 'asc' }],
    vencidos: [{ fechaVencimiento: 'asc' }, { nombre: 'asc' }],
  };

  const entradas = await Promise.all(
    (Object.keys(filtros) as Array<keyof typeof filtros>).map(async (clave) => {
      const [total, productos] = await Promise.all([
        prisma.producto.count({ where: filtros[clave] }),
        prisma.producto.findMany({
          where: filtros[clave],
          orderBy: orden[clave],
          take: MAXIMO_ALERTAS_LISTADAS,
          include: { categoria: true },
        }),
      ]);
      return [clave, { total, productos: productos.map(mapearProductoAlerta) }] as const;
    }),
  );
  return { fecha: fechaADia(hoy), ...Object.fromEntries(entradas) } as {
    fecha: string;
  } & Record<keyof typeof filtros, { total: number; productos: ReturnType<typeof mapearProductoAlerta>[] }>;
}
