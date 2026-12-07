import type { MetodoPago, TipoItemVenta } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { obtenerAlertasInventario, obtenerResumen } from '../src/services/dashboard.service.js';
import { clavePunto, clavesDelPeriodo, ventanaDashboard } from '../src/utils/dashboard.js';
import { diaAFecha, diaDeNegocio } from '../src/utils/promociones.js';
import { crearSesionConPermisos, limpiarBaseDeDatos } from './helpers/fixtures.js';

beforeEach(async () => {
  await limpiarBaseDeDatos();
});

afterAll(async () => {
  await prisma.$disconnect();
});

// Miércoles 9 de diciembre de 2026, 10:00 en Colombia.
const AHORA = new Date('2026-12-09T15:00:00Z');

describe('ventanas de tiempo en hora de Colombia', () => {
  it('día: de las 00:00 a las 23:59:59.999 de Bogotá, por hora', () => {
    const v = ventanaDashboard('dia', AHORA);
    expect(v.desde.toISOString()).toBe('2026-12-09T05:00:00.000Z');
    expect(v.hasta.toISOString()).toBe('2026-12-10T04:59:59.999Z');
    expect(v.granularidad).toBe('hora');
    expect(clavesDelPeriodo(v)).toHaveLength(24);
  });

  it('el día cambia a las 05:00 UTC, no a medianoche UTC', () => {
    expect(ventanaDashboard('dia', new Date('2026-12-10T04:59:00Z')).desdeDia).toBe('2026-12-09');
    expect(ventanaDashboard('dia', new Date('2026-12-10T05:00:00Z')).desdeDia).toBe('2026-12-10');
  });

  it('semana: de lunes a domingo, por día', () => {
    const v = ventanaDashboard('semana', AHORA);
    expect([v.desdeDia, v.hastaDia]).toEqual(['2026-12-07', '2026-12-13']);
    expect(v.granularidad).toBe('dia');
    expect(clavesDelPeriodo(v)).toHaveLength(7);
    // Un domingo todavía pertenece a la semana que termina.
    expect(ventanaDashboard('semana', new Date('2026-12-14T04:00:00Z')).desdeDia).toBe('2026-12-07');
  });

  it('mes y año: calendario completo; febrero bisiesto tiene 29 días', () => {
    const mes = ventanaDashboard('mes', AHORA);
    expect([mes.desdeDia, mes.hastaDia]).toEqual(['2026-12-01', '2026-12-31']);
    expect(clavesDelPeriodo(mes)).toHaveLength(31);
    expect(ventanaDashboard('mes', new Date('2028-02-10T15:00:00Z')).hastaDia).toBe('2028-02-29');
    const anio = ventanaDashboard('anio', AHORA);
    expect([anio.desdeDia, anio.hastaDia, anio.granularidad]).toEqual(['2026-01-01', '2026-12-31', 'mes']);
    expect(clavesDelPeriodo(anio)).toHaveLength(12);
  });

  it('rango corto se agrupa por día y rango largo por mes', () => {
    const corto = ventanaDashboard('rango', AHORA, { desde: '2026-11-01', hasta: '2026-12-31' });
    expect(corto.granularidad).toBe('dia');
    expect(clavesDelPeriodo(corto)).toHaveLength(61);
    const largo = ventanaDashboard('rango', AHORA, { desde: '2026-10-01', hasta: '2026-12-31' });
    expect(largo.granularidad).toBe('mes');
    expect(clavesDelPeriodo(largo)).toEqual(['2026-10', '2026-11', '2026-12']);
  });

  it('asigna cada venta a su hora, día o mes de Bogotá', () => {
    const instante = new Date('2026-12-10T04:59:59Z');
    expect(clavePunto(instante, 'hora')).toBe('2026-12-09T23');
    expect(clavePunto(instante, 'dia')).toBe('2026-12-09');
    expect(clavePunto(new Date('2026-12-01T04:00:00Z'), 'mes')).toBe('2026-11');
  });
});

describe('resumen del dashboard', () => {
  async function venta(
    instante: string,
    metodoPago: MetodoPago,
    lineas: Array<{ tipo: TipoItemVenta; id: number; nombre: string; cantidad: number; subtotal: number }>,
  ) {
    const usuario =
      (await prisma.usuario.findFirst()) ??
      (await (async () => {
        await crearSesionConPermisos(app, ['dashboard.ver'], 'dueno@prueba.test');
        return prisma.usuario.findFirstOrThrow();
      })());
    const total = lineas.reduce((suma, linea) => suma + linea.subtotal, 0);
    return prisma.venta.create({
      data: {
        usuarioId: usuario.id,
        fechaVenta: new Date(instante),
        subtotal: total,
        total,
        metodoPago,
        detalles: {
          create: lineas.map((l) => ({
            tipoItem: l.tipo,
            referenciaId: l.id,
            descripcionHistorica: l.nombre,
            cantidad: l.cantidad,
            precioUnitario: l.subtotal / l.cantidad,
            subtotal: l.subtotal,
          })),
        },
      },
    });
  }

  const bano = (cantidad: number, subtotal: number) => ({ tipo: 'SERVICIO' as const, id: 1, nombre: 'Baño', cantidad, subtotal });
  const spa = { tipo: 'PAQUETE' as const, id: 2, nombre: 'Paquete spa', cantidad: 1, subtotal: 90000 };
  const shampoo = (cantidad: number, subtotal: number) => ({ tipo: 'PRODUCTO' as const, id: 10, nombre: 'Shampoo', cantidad, subtotal });

  async function sembrarVentas() {
    await venta('2026-12-09T14:00:00Z', 'EFECTIVO', [bano(2, 60000), shampoo(1, 20000)]); // hoy 09:00
    await venta('2026-12-09T22:30:00Z', 'TARJETA', [spa]); // hoy 17:30
    await venta('2026-12-10T05:30:00Z', 'TRANSFERENCIA', [shampoo(3, 45000)]); // jueves 00:30: semana, no hoy
    await venta('2026-12-07T04:30:00Z', 'EFECTIVO', [bano(1, 30000)]); // domingo 6 23:30: semana anterior
    await venta('2026-11-15T17:00:00Z', 'OTRO', [{ tipo: 'PRODUCTO', id: 11, nombre: 'Cepillo', cantidad: 1, subtotal: 10000 }]);
    await venta('2025-12-31T23:00:00Z', 'EFECTIVO', [bano(1, 30000)]); // año anterior
  }

  it('día: KPIs, desglose servicios/productos, métodos de pago y serie por hora', async () => {
    await sembrarVentas();
    const r = await obtenerResumen({ periodo: 'dia' }, AHORA);
    expect(r.kpis).toEqual({
      totalVendido: 170000,
      cantidadVentas: 2,
      ticketPromedio: 85000,
      serviciosRealizados: 3,
      ingresosServicios: 150000,
      ingresosProductos: 20000,
    });
    expect(r.composicion.servicios.porcentaje).toBe(88.2);
    expect(r.composicion.productos.porcentaje).toBe(11.8);
    expect(r.metodosPago.map((m) => [m.metodo, m.total, m.ventas])).toEqual([
      ['TARJETA', 90000, 1],
      ['EFECTIVO', 80000, 1],
    ]);
    expect(r.serie).toHaveLength(24);
    expect(r.serie.find((p) => p.clave === '2026-12-09T09')).toMatchObject({ servicios: 60000, productos: 20000, total: 80000 });
    expect(r.serie.find((p) => p.clave === '2026-12-09T17')).toMatchObject({ servicios: 90000, productos: 0 });
    expect(r.serie.reduce((suma, p) => suma + p.total, 0)).toBe(r.kpis.totalVendido);
  });

  it('semana, mes y año incluyen solo las ventas de su periodo', async () => {
    await sembrarVentas();
    const semana = await obtenerResumen({ periodo: 'semana' }, AHORA);
    expect([semana.kpis.totalVendido, semana.kpis.cantidadVentas]).toEqual([215000, 3]);
    expect(semana.kpis.ticketPromedio).toBe(71666.67);
    expect(semana.serie).toHaveLength(7);
    expect(semana.serie.find((p) => p.clave === '2026-12-10')?.productos).toBe(45000);

    const mes = await obtenerResumen({ periodo: 'mes' }, AHORA);
    expect(mes.kpis.totalVendido).toBe(245000);
    expect(mes.serie).toHaveLength(31);

    const anio = await obtenerResumen({ periodo: 'anio' }, AHORA);
    expect(anio.kpis.totalVendido).toBe(255000);
    expect(anio.granularidad).toBe('mes');
    expect(anio.serie.find((p) => p.clave === '2026-11')?.productos).toBe(10000);
  });

  it('rango personalizado: corto por día, largo por mes, y un rango sin ventas queda en cero', async () => {
    await sembrarVentas();
    const corto = await obtenerResumen({ periodo: 'rango', desde: '2026-12-09', hasta: '2026-12-10' }, AHORA);
    expect(corto.granularidad).toBe('dia');
    expect(corto.serie.map((p) => p.clave)).toEqual(['2026-12-09', '2026-12-10']);
    expect(corto.kpis.cantidadVentas).toBe(3);

    const largo = await obtenerResumen({ periodo: 'rango', desde: '2025-12-01', hasta: '2026-12-31' }, AHORA);
    expect(largo.granularidad).toBe('mes');
    expect(largo.serie).toHaveLength(13);
    expect(largo.kpis.totalVendido).toBe(285000);

    const vacio = await obtenerResumen({ periodo: 'rango', desde: '2024-01-01', hasta: '2024-01-31' }, AHORA);
    expect(vacio.kpis).toEqual({
      totalVendido: 0,
      cantidadVentas: 0,
      ticketPromedio: 0,
      serviciosRealizados: 0,
      ingresosServicios: 0,
      ingresosProductos: 0,
    });
    expect(vacio.metodosPago).toEqual([]);
    expect(vacio.topServicios).toEqual([]);
    expect(vacio.composicion.servicios.porcentaje).toBe(0);
  });

  it('rankings por cantidad: servicios (con paquetes) y productos', async () => {
    await sembrarVentas();
    const semana = await obtenerResumen({ periodo: 'semana' }, AHORA);
    expect(semana.topServicios).toEqual([
      { tipo: 'SERVICIO', id: 1, nombre: 'Baño', cantidad: 2, ingresos: 60000 },
      { tipo: 'PAQUETE', id: 2, nombre: 'Paquete spa', cantidad: 1, ingresos: 90000 },
    ]);
    expect(semana.topProductos).toEqual([{ tipo: 'PRODUCTO', id: 10, nombre: 'Shampoo', cantidad: 4, ingresos: 65000 }]);

    const mes = await obtenerResumen({ periodo: 'mes' }, AHORA);
    expect(mes.topServicios[0]).toMatchObject({ nombre: 'Baño', cantidad: 3, ingresos: 90000 });
  });

  it('el ranking se limita a 5 elementos', async () => {
    const lineas = Array.from({ length: 7 }, (_, i) => ({
      tipo: 'SERVICIO' as const,
      id: 100 + i,
      nombre: `Servicio ${i}`,
      cantidad: i + 1,
      subtotal: 1000 * (i + 1),
    }));
    await venta('2026-12-09T14:00:00Z', 'EFECTIVO', lineas);
    const r = await obtenerResumen({ periodo: 'dia' }, AHORA);
    expect(r.topServicios).toHaveLength(5);
    expect(r.topServicios[0]?.nombre).toBe('Servicio 6');
  });
});

describe('API del dashboard', () => {
  const sesionAdmin = () => crearSesionConPermisos(app, ['dashboard.ver'], 'admin@prueba.test');
  const sesionRecepcion = () => crearSesionConPermisos(app, ['ventas.registrar'], 'recepcion@prueba.test');

  it('exige sesión y permiso dashboard.ver', async () => {
    expect((await request(app).get('/api/dashboard/resumen')).status).toBe(401);
    const recepcion = await sesionRecepcion();
    expect((await request(app).get('/api/dashboard/resumen').set('Cookie', recepcion)).status).toBe(403);
    expect((await request(app).get('/api/dashboard/alertas-inventario').set('Cookie', recepcion)).status).toBe(403);
    const admin = await sesionAdmin();
    expect((await request(app).get('/api/dashboard/resumen').set('Cookie', admin)).status).toBe(200);
    expect((await request(app).get('/api/dashboard/alertas-inventario').set('Cookie', admin)).status).toBe(200);
  });

  it('usa "dia" por defecto y devuelve la forma esperada', async () => {
    const admin = await sesionAdmin();
    const { body } = await request(app).get('/api/dashboard/resumen').set('Cookie', admin);
    expect(body.periodo).toBe('dia');
    expect(body.desde).toBe(diaDeNegocio());
    expect(Object.keys(body)).toEqual(
      expect.arrayContaining(['kpis', 'composicion', 'metodosPago', 'serie', 'topServicios', 'topProductos']),
    );
  });

  it('suma una venta real registrada hoy', async () => {
    const admin = await sesionAdmin();
    const usuario = await prisma.usuario.findFirstOrThrow();
    await prisma.venta.create({
      data: {
        usuarioId: usuario.id,
        subtotal: 50000,
        total: 50000,
        metodoPago: 'EFECTIVO',
        detalles: { create: [{ tipoItem: 'SERVICIO', referenciaId: 1, descripcionHistorica: 'Baño', cantidad: 1, precioUnitario: 50000, subtotal: 50000 }] },
      },
    });
    const { body } = await request(app).get('/api/dashboard/resumen?periodo=dia').set('Cookie', admin);
    expect(body.kpis.totalVendido).toBe(50000);
    expect(body.kpis.serviciosRealizados).toBe(1);
  });

  it.each([
    ['rango sin fechas', 'periodo=rango', ['desde', 'hasta']],
    ['fecha inexistente', 'periodo=rango&desde=2026-02-30&hasta=2026-03-01', ['desde']],
    ['formato incorrecto', 'periodo=rango&desde=01/02/2026&hasta=2026-03-01', ['desde']],
    ['hasta anterior a desde', 'periodo=rango&desde=2026-03-02&hasta=2026-03-01', ['hasta']],
    ['más de 5 años', 'periodo=rango&desde=2020-01-01&hasta=2026-01-02', ['hasta']],
    ['fechas con otro periodo', 'periodo=mes&desde=2026-03-01', ['desde']],
    ['periodo desconocido', 'periodo=decada', ['periodo']],
  ])('rechaza con 400: %s', async (_nombre, consulta, campos) => {
    const admin = await sesionAdmin();
    const { status, body } = await request(app).get(`/api/dashboard/resumen?${consulta}`).set('Cookie', admin);
    expect(status).toBe(400);
    expect((body.detalles as Array<{ campo: string }>).map((d) => d.campo)).toEqual(expect.arrayContaining(campos));
  });

  it('acepta un rango de exactamente 5 años', async () => {
    const admin = await sesionAdmin();
    const { status } = await request(app).get('/api/dashboard/resumen?periodo=rango&desde=2021-01-01&hasta=2025-12-31').set('Cookie', admin);
    expect(status).toBe(200);
  });
});

describe('alertas de inventario', () => {
  const enDias = (dias: number) => diaAFecha(diaDeNegocio(new Date(Date.now() + dias * 86_400_000)));

  async function sembrarProductos() {
    const categoria = await prisma.categoriaProducto.create({ data: { nombre: 'Pruebas' } });
    const base = { categoriaId: categoria.id, precioVenta: 10000 };
    await prisma.producto.createMany({
      data: [
        { ...base, nombre: 'Agotado', stockActual: 0, stockMinimo: 5 },
        { ...base, nombre: 'Bajo', stockActual: 3, stockMinimo: 5 },
        { ...base, nombre: 'En el mínimo', stockActual: 5, stockMinimo: 5 },
        { ...base, nombre: 'Por vencer', stockActual: 50, stockMinimo: 5, fechaVencimiento: enDias(10) },
        { ...base, nombre: 'Vence hoy', stockActual: 50, stockMinimo: 5, fechaVencimiento: enDias(0) },
        { ...base, nombre: 'Vencido', stockActual: 50, stockMinimo: 5, fechaVencimiento: enDias(-1) },
        { ...base, nombre: 'Sano', stockActual: 50, stockMinimo: 5, fechaVencimiento: enDias(90) },
        { ...base, nombre: 'Inactivo agotado', stockActual: 0, stockMinimo: 5, activo: false },
      ],
    });
  }

  it('cuenta y lista sin stock, stock bajo, por vencer y vencidos (solo productos activos)', async () => {
    await sembrarProductos();
    const r = await obtenerAlertasInventario();
    expect(r.sinStock.total).toBe(1);
    expect(r.sinStock.productos.map((p) => p.nombre)).toEqual(['Agotado']);
    expect(r.stockBajo.total).toBe(3);
    expect(r.stockBajo.productos.map((p) => p.nombre)).toEqual(['Agotado', 'Bajo', 'En el mínimo']);
    expect(r.proximosAVencer.productos.map((p) => p.nombre)).toEqual(['Vence hoy', 'Por vencer']);
    expect(r.vencidos.productos.map((p) => p.nombre)).toEqual(['Vencido']);
    expect(r.vencidos.productos[0]).toMatchObject({ categoria: 'Pruebas', stockActual: 50 });
  });

  it('el listado se limita a 10 pero el total es el real', async () => {
    const categoria = await prisma.categoriaProducto.create({ data: { nombre: 'Muchos' } });
    await prisma.producto.createMany({
      data: Array.from({ length: 12 }, (_, i) => ({ categoriaId: categoria.id, nombre: `Agotado ${i}`, precioVenta: 1000, stockActual: 0 })),
    });
    const r = await obtenerAlertasInventario();
    expect(r.sinStock.total).toBe(12);
    expect(r.sinStock.productos).toHaveLength(10);
  });

  it('responde por HTTP y sin alertas devuelve ceros', async () => {
    const admin = await crearSesionConPermisos(app, ['dashboard.ver'], 'admin@prueba.test');
    const { status, body } = await request(app).get('/api/dashboard/alertas-inventario').set('Cookie', admin);
    expect(status).toBe(200);
    expect([body.sinStock.total, body.stockBajo.total, body.proximosAVencer.total, body.vencidos.total]).toEqual([0, 0, 0, 0]);
  });
});
