import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { diaAFecha, diaDeNegocio } from '../src/utils/promociones.js';
import { leerNumeroVenta } from '../src/utils/ventas.js';
import { crearSesionConPermisos, limpiarBaseDeDatos } from './helpers/fixtures.js';

beforeEach(async () => {
  await limpiarBaseDeDatos();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const sesionCaja = () => crearSesionConPermisos(app, ['ventas.registrar'], 'caja@prueba.test');

const diaRelativo = (dias: number) => diaAFecha(diaDeNegocio(new Date(Date.now() + dias * 86_400_000)));

async function crearEscenario() {
  const propietario = await prisma.propietario.create({
    data: { documento: '1020304050', nombreCompleto: 'Laura Gómez', telefono: '3001234567' },
  });
  const otroPropietario = await prisma.propietario.create({
    data: { documento: '99887766', nombreCompleto: 'Pedro Ruiz', telefono: '3007654321' },
  });
  const mascota = await prisma.mascota.create({
    data: { propietarioId: propietario.id, nombre: 'Rocky', especie: 'PERRO' },
  });
  const categoria = await prisma.categoriaProducto.create({ data: { nombre: 'Shampoo' } });
  const producto = (nombre: string, precioVenta: string, stockActual: number, extra: { activo?: boolean; fechaVencimiento?: Date } = {}) =>
    prisma.producto.create({ data: { categoriaId: categoria.id, nombre, precioVenta, stockActual, ...extra } });
  const shampoo = await producto('Shampoo avena', '20000', 10);
  const juguete = await producto('Hueso', '8500', 3);
  const inactivo = await producto('Collar viejo', '5000', 5, { activo: false });
  const vencido = await producto('Vitamina vencida', '12000', 5, { fechaVencimiento: diaRelativo(-1) });
  return { propietario, otroPropietario, mascota, shampoo, juguete, inactivo, vencido };
}

type Escenario = Awaited<ReturnType<typeof crearEscenario>>;

async function crearOrdenCobrable(
  mascotaId: number,
  estado: 'PENDIENTE' | 'EN_PROCESO' | 'FINALIZADO' | 'CANCELADO' = 'FINALIZADO',
) {
  const usuario = await prisma.usuario.findFirstOrThrow();
  return prisma.ordenServicio.create({
    data: {
      mascotaId,
      usuarioId: usuario.id,
      estado,
      detalles: {
        create: [
          {
            tipoItem: 'PAQUETE',
            referenciaId: 1,
            descripcion: 'Spa',
            precioAplicado: '35000',
            cantidad: 1,
            descuentoAplicado: '5000',
            promocionId: 7,
            promocionDescripcion: 'Promo spa (precio fijo 30000)',
            incluye: JSON.stringify([{ id: 1, nombre: 'Baño' }]),
          },
        ],
      },
    },
  });
}

function crearPromocion(datos: {
  tipoDescuento: 'PORCENTAJE' | 'PRECIO_FIJO' | 'DOS_POR_UNO';
  valor?: string;
  aplicaA?: 'PRODUCTO' | 'GENERAL' | 'SERVICIO';
  referenciaId?: number;
  fechaFin?: Date;
}) {
  return prisma.promocion.create({
    data: {
      nombre: `Promo ${datos.tipoDescuento}`,
      tipoDescuento: datos.tipoDescuento,
      valor: datos.valor ?? '0',
      aplicaA: datos.aplicaA ?? 'PRODUCTO',
      referenciaId: datos.referenciaId ?? null,
      fechaFin: datos.fechaFin ?? null,
    },
  });
}

interface Pedido {
  propietarioId?: number | null;
  ordenIds?: number[];
  productos?: Array<{ productoId: number; cantidad: number; promocionId?: number }>;
}

const cotizar = (cookie: string, pedido: Pedido) =>
  request(app).post('/api/ventas/cotizar').set('Cookie', cookie).send(pedido);

const vender = (cookie: string, pedido: Pedido, totalEsperado: number, extra: Record<string, unknown> = {}) =>
  request(app)
    .post('/api/ventas')
    .set('Cookie', cookie)
    .send({ ...pedido, metodoPago: 'EFECTIVO', totalEsperado, ...extra });

async function venderOk(cookie: string, pedido: Pedido, extra: Record<string, unknown> = {}) {
  const vista = await cotizar(cookie, pedido);
  expect(vista.status, JSON.stringify(vista.body)).toBe(200);
  const respuesta = await vender(cookie, pedido, (vista.body as { total: number }).total, extra);
  expect(respuesta.status, JSON.stringify(respuesta.body)).toBe(201);
  return respuesta.body as { id: number; total: number };
}

const stockDe = async (id: number) => (await prisma.producto.findUniqueOrThrow({ where: { id } })).stockActual;

const unidades = (escenario: Escenario, cantidad = 1) => [{ productoId: escenario.shampoo.id, cantidad }];

describe('permisos de ventas', () => {
  it('exige sesión y el permiso ventas.registrar', async () => {
    expect((await request(app).get('/api/ventas')).status).toBe(401);
    const sinPermiso = await crearSesionConPermisos(app, ['ordenes.gestionar', 'productos.ver'], 'otro@prueba.test');
    expect((await request(app).get('/api/ventas').set('Cookie', sinPermiso)).status).toBe(403);
    expect((await cotizar(sinPermiso, {})).status).toBe(403);
    expect((await vender(sinPermiso, {}, 0)).status).toBe(403);
  });

  it('un rol que solo vende puede usar las consultas de la caja, pero no editar ni borrar ventas', async () => {
    const cookie = await sesionCaja();
    const e = await crearEscenario();
    await crearOrdenCobrable(e.mascota.id);

    const propietarios = await request(app).get('/api/ventas/propietarios?busqueda=laura').set('Cookie', cookie);
    expect(propietarios.body).toMatchObject([{ documento: '1020304050', ordenesPorCobrar: 1 }]);

    const productos = await request(app).get('/api/ventas/productos').set('Cookie', cookie);
    const nombres = (productos.body as Array<{ nombre: string }>).map((p) => p.nombre);
    expect(nombres).toEqual(['Hueso', 'Shampoo avena', 'Vitamina vencida']);

    const pendientes = await request(app)
      .get(`/api/ventas/ordenes-pendientes?propietarioId=${e.propietario.id}`)
      .set('Cookie', cookie);
    expect(pendientes.body).toHaveLength(1);

    const venta = await venderOk(cookie, { productos: unidades(e) });
    expect((await request(app).delete(`/api/ventas/${venta.id}`).set('Cookie', cookie)).status).toBe(404);
    expect((await request(app).put(`/api/ventas/${venta.id}`).set('Cookie', cookie)).status).toBe(404);
  });
});

describe('venta de productos y stock', () => {
  it('vende a cliente mostrador, descuenta stock y congela el precio', async () => {
    const cookie = await sesionCaja();
    const e = await crearEscenario();

    const venta = await venderOk(cookie, {
      productos: [
        { productoId: e.shampoo.id, cantidad: 2 },
        { productoId: e.juguete.id, cantidad: 3 },
      ],
    });
    expect(venta).toMatchObject({ total: 65500, subtotal: 65500, descuentoTotal: 0, propietario: null, metodoPago: 'EFECTIVO' });
    expect(await stockDe(e.shampoo.id)).toBe(8);
    expect(await stockDe(e.juguete.id)).toBe(0);

    await prisma.producto.update({ where: { id: e.shampoo.id }, data: { precioVenta: '99000', nombre: 'Otro nombre' } });
    const recibo = await request(app).get(`/api/ventas/${venta.id}`).set('Cookie', cookie);
    expect(recibo.body.items[0]).toMatchObject({ descripcion: 'Shampoo avena', precioUnitario: 20000, cantidad: 2, total: 40000 });
    expect(recibo.body.registradaPor.nombreCompleto).toBe('Usuario de Prueba');
  });

  it('la vista previa no guarda ni descuenta', async () => {
    const cookie = await sesionCaja();
    const e = await crearEscenario();
    const vista = await cotizar(cookie, { productos: unidades(e, 4) });
    expect(vista.body.total).toBe(80000);
    expect(await stockDe(e.shampoo.id)).toBe(10);
    expect(await prisma.venta.count()).toBe(0);
  });

  it('rechaza stock insuficiente sin dejar cambios parciales', async () => {
    const cookie = await sesionCaja();
    const e = await crearEscenario();
    const respuesta = await vender(
      cookie,
      { productos: [{ productoId: e.shampoo.id, cantidad: 1 }, { productoId: e.juguete.id, cantidad: 4 }] },
      54000,
    );
    expect(respuesta.status).toBe(409);
    expect(respuesta.body.codigo).toBe('STOCK_INSUFICIENTE');
    expect(respuesta.body.mensaje).toContain('Disponibles: 3');
    expect(await stockDe(e.shampoo.id)).toBe(10);
    expect(await prisma.venta.count()).toBe(0);
  });

  it('dos ventas simultáneas no pueden llevarse la última unidad', async () => {
    const cookie = await sesionCaja();
    const e = await crearEscenario();
    await prisma.producto.update({ where: { id: e.juguete.id }, data: { stockActual: 1 } });
    const pedido = { productos: [{ productoId: e.juguete.id, cantidad: 1 }] };

    const respuestas = await Promise.all([vender(cookie, pedido, 8500), vender(cookie, pedido, 8500)]);
    expect(respuestas.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await stockDe(e.juguete.id)).toBe(0);
    expect(await prisma.venta.count()).toBe(1);
  });

  it('bloquea productos inactivos y vencidos; el que vence hoy sí se vende', async () => {
    const cookie = await sesionCaja();
    const e = await crearEscenario();
    const inactivo = await cotizar(cookie, { productos: [{ productoId: e.inactivo.id, cantidad: 1 }] });
    expect(inactivo.body.codigo).toBe('PRODUCTO_INACTIVO');
    const vencido = await vender(cookie, { productos: [{ productoId: e.vencido.id, cantidad: 1 }] }, 12000);
    expect(vencido.status).toBe(409);
    expect(vencido.body.codigo).toBe('PRODUCTO_VENCIDO');

    await prisma.producto.update({ where: { id: e.vencido.id }, data: { fechaVencimiento: diaRelativo(0) } });
    await venderOk(cookie, { productos: [{ productoId: e.vencido.id, cantidad: 1 }] });
  });

  it('valida la entrada', async () => {
    const cookie = await sesionCaja();
    const e = await crearEscenario();
    const casos: Pedido[] = [
      {},
      { productos: [{ productoId: e.shampoo.id, cantidad: 0 }] },
      { productos: [...unidades(e), ...unidades(e)] },
      { productos: [{ productoId: 999999, cantidad: 1 }] },
      { propietarioId: 999999, productos: unidades(e) },
    ];
    for (const caso of casos) {
      expect((await cotizar(cookie, caso)).status, JSON.stringify(caso)).toBe(400);
    }
    // Los precios no se aceptan desde el cliente.
    const conPrecio = await vender(cookie, { productos: unidades(e) }, 1, { total: 1 });
    expect(conPrecio.status).toBe(400);
    const sinMetodo = await request(app)
      .post('/api/ventas')
      .set('Cookie', cookie)
      .send({ productos: unidades(e), totalEsperado: 20000 });
    expect(sinMetodo.status).toBe(400);
  });

  it('no registra si el total cambió desde la vista previa', async () => {
    const cookie = await sesionCaja();
    const e = await crearEscenario();
    await prisma.producto.update({ where: { id: e.shampoo.id }, data: { precioVenta: '25000' } });
    const respuesta = await vender(cookie, { productos: unidades(e) }, 20000);
    expect(respuesta.status).toBe(409);
    expect(respuesta.body.codigo).toBe('TOTAL_CAMBIADO');
    expect(await stockDe(e.shampoo.id)).toBe(10);
  });
});

describe('promociones sobre productos', () => {
  it.each([
    { tipoDescuento: 'PORCENTAJE' as const, valor: '10', cantidad: 3, descuento: 6000 },
    { tipoDescuento: 'PRECIO_FIJO' as const, valor: '15000', cantidad: 2, descuento: 10000 },
    { tipoDescuento: 'DOS_POR_UNO' as const, valor: '0', cantidad: 5, descuento: 40000 },
  ])('aplica $tipoDescuento y congela la promoción', async ({ tipoDescuento, valor, cantidad, descuento }) => {
    const cookie = await sesionCaja();
    const e = await crearEscenario();
    const promocion = await crearPromocion({ tipoDescuento, valor, referenciaId: e.shampoo.id });

    const venta = await venderOk(cookie, {
      productos: [{ productoId: e.shampoo.id, cantidad, promocionId: promocion.id }],
    });
    expect(venta).toMatchObject({ subtotal: 20000 * cantidad, descuentoTotal: descuento, total: 20000 * cantidad - descuento });

    await prisma.promocion.update({ where: { id: promocion.id }, data: { nombre: 'Cambiada', activo: false } });
    const recibo = await request(app).get(`/api/ventas/${venta.id}`).set('Cookie', cookie);
    expect(recibo.body.items[0].promocionDescripcion).toContain(`Promo ${tipoDescuento}`);
    expect(recibo.body.items[0].descuento).toBe(descuento);
  });

  it('admite promociones generales y rechaza las vencidas o de otro ítem', async () => {
    const cookie = await sesionCaja();
    const e = await crearEscenario();
    const general = await crearPromocion({ tipoDescuento: 'PORCENTAJE', valor: '50', aplicaA: 'GENERAL' });
    const vencida = await crearPromocion({ tipoDescuento: 'PORCENTAJE', valor: '50', referenciaId: e.shampoo.id, fechaFin: diaRelativo(-1) });
    const deOtro = await crearPromocion({ tipoDescuento: 'PORCENTAJE', valor: '50', referenciaId: e.juguete.id });

    const lista = await request(app).get('/api/ventas/productos?busqueda=avena').set('Cookie', cookie);
    expect((lista.body[0].promociones as Array<{ id: number }>).map((p) => p.id)).toEqual([general.id]);

    const conPromo = (promocionId: number) => cotizar(cookie, { productos: [{ productoId: e.shampoo.id, cantidad: 1, promocionId }] });
    expect((await conPromo(general.id)).body.total).toBe(10000);
    expect((await conPromo(vencida.id)).status).toBe(409);
    expect((await conPromo(deOtro.id)).status).toBe(409);
    expect((await conPromo(999999)).status).toBe(400);
  });
});

describe('cobro unificado de órdenes', () => {
  it('cobra orden y productos en un recibo con los valores congelados de la orden', async () => {
    const cookie = await sesionCaja();
    const e = await crearEscenario();
    const orden = await crearOrdenCobrable(e.mascota.id);

    const venta = await venderOk(cookie, { propietarioId: e.propietario.id, ordenIds: [orden.id], productos: unidades(e) });
    expect(venta).toMatchObject({
      subtotal: 55000,
      descuentoTotal: 5000,
      total: 50000,
      ordenIds: [orden.id],
      propietario: { documento: '1020304050' },
      items: [
        {
          tipo: 'PAQUETE',
          descripcion: 'Spa',
          mascota: { nombre: 'Rocky' },
          promocionDescripcion: 'Promo spa (precio fijo 30000)',
          incluye: [{ id: 1, nombre: 'Baño' }],
          total: 30000,
        },
        { tipo: 'PRODUCTO', mascota: null, total: 20000 },
      ],
    });
    const guardada = await prisma.ordenServicio.findUniqueOrThrow({ where: { id: orden.id } });
    expect(guardada.ventaId).toBe(venta.id);
    expect(await stockDe(e.shampoo.id)).toBe(9);
  });

  it('impide cobrar dos veces la misma orden, también en paralelo', async () => {
    const cookie = await sesionCaja();
    const e = await crearEscenario();
    const primera = await crearOrdenCobrable(e.mascota.id);
    const pedido = { propietarioId: e.propietario.id, ordenIds: [primera.id] };
    await venderOk(cookie, pedido);

    const repetida = await vender(cookie, { ...pedido, productos: unidades(e) }, 50000);
    expect(repetida.status).toBe(409);
    expect(repetida.body.codigo).toBe('ORDEN_YA_COBRADA');
    expect(await stockDe(e.shampoo.id)).toBe(10);

    const segunda = await crearOrdenCobrable(e.mascota.id);
    const otroPedido = { propietarioId: e.propietario.id, ordenIds: [segunda.id], productos: unidades(e) };
    const respuestas = await Promise.all([vender(cookie, otroPedido, 50000), vender(cookie, otroPedido, 50000)]);
    expect(respuestas.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await prisma.venta.count()).toBe(2);
    expect(await stockDe(e.shampoo.id)).toBe(9);
  });

  it('solo cobra órdenes finalizadas y del propietario indicado', async () => {
    const cookie = await sesionCaja();
    const e = await crearEscenario();
    for (const estado of ['PENDIENTE', 'EN_PROCESO', 'CANCELADO'] as const) {
      const orden = await crearOrdenCobrable(e.mascota.id, estado);
      const respuesta = await cotizar(cookie, { propietarioId: e.propietario.id, ordenIds: [orden.id] });
      expect(respuesta.body.codigo).toBe('ORDEN_NO_COBRABLE');
    }
    const lista = await request(app)
      .get(`/api/ventas/ordenes-pendientes?propietarioId=${e.propietario.id}`)
      .set('Cookie', cookie);
    expect(lista.body).toEqual([]);

    const finalizada = await crearOrdenCobrable(e.mascota.id);
    expect((await cotizar(cookie, { ordenIds: [finalizada.id] })).status).toBe(400);
    expect((await cotizar(cookie, { propietarioId: e.otroPropietario.id, ordenIds: [finalizada.id] })).status).toBe(409);
  });

  it('un propietario inactivo puede pagar órdenes, pero no comprar solo productos', async () => {
    const cookie = await sesionCaja();
    const e = await crearEscenario();
    const orden = await crearOrdenCobrable(e.mascota.id);
    await prisma.propietario.update({ where: { id: e.propietario.id }, data: { activo: false } });

    expect((await cotizar(cookie, { propietarioId: e.propietario.id, productos: unidades(e) })).status).toBe(409);
    await venderOk(cookie, { propietarioId: e.propietario.id, ordenIds: [orden.id] });
  });
});

describe('listado e historial', () => {
  it('filtra por búsqueda, tipo de cliente, método y fecha', async () => {
    const cookie = await sesionCaja();
    const e = await crearEscenario();
    const mostrador = await venderOk(cookie, { productos: unidades(e) });
    const conCliente = await venderOk(cookie, { propietarioId: e.propietario.id, productos: unidades(e) }, { metodoPago: 'TARJETA' });

    const ids = async (query: string) => {
      const respuesta = await request(app).get(`/api/ventas?${query}`).set('Cookie', cookie);
      expect(respuesta.status, JSON.stringify(respuesta.body)).toBe(200);
      return (respuesta.body.datos as Array<{ id: number }>).map((v) => v.id);
    };
    const hoy = diaDeNegocio();
    expect(await ids('')).toEqual([conCliente.id, mostrador.id]);
    expect(await ids('direccion=asc')).toEqual([mostrador.id, conCliente.id]);
    expect(await ids('cliente=mostrador')).toEqual([mostrador.id]);
    expect(await ids('cliente=propietario')).toEqual([conCliente.id]);
    expect(await ids('metodoPago=TARJETA')).toEqual([conCliente.id]);
    expect(await ids('busqueda=1.020.304')).toEqual([conCliente.id]);
    expect(await ids('busqueda=laura')).toEqual([conCliente.id]);
    expect(await ids(`busqueda=%23${mostrador.id}`)).toEqual([mostrador.id]);
    expect(await ids(`propietarioId=${e.otroPropietario.id}`)).toEqual([]);
    expect(await ids(`desde=${hoy}&hasta=${hoy}`)).toHaveLength(2);
    expect(await ids('hasta=2000-01-01')).toEqual([]);
    expect((await request(app).get('/api/ventas/999999').set('Cookie', cookie)).status).toBe(404);
  });

  it('el historial del propietario muestra compras, total pagado y órdenes cobradas', async () => {
    const cookie = await sesionCaja();
    const gestion = await crearSesionConPermisos(app, ['propietarios.gestionar', 'mascotas.gestionar'], 'gestion@prueba.test');
    const e = await crearEscenario();
    const orden = await crearOrdenCobrable(e.mascota.id);
    const venta = await venderOk(cookie, { propietarioId: e.propietario.id, ordenIds: [orden.id] });
    await venderOk(cookie, { propietarioId: e.propietario.id, productos: unidades(e) });
    await venderOk(cookie, { productos: unidades(e) });

    const compras = await request(app).get(`/api/propietarios/${e.propietario.id}/compras`).set('Cookie', gestion);
    expect(compras.status).toBe(200);
    expect(compras.body.resumen).toEqual({ compras: 2, totalPagado: 50000 });
    expect(compras.body.datos).toHaveLength(2);

    const historial = await request(app).get(`/api/mascotas/${e.mascota.id}/historial`).set('Cookie', gestion);
    expect(historial.body.datos[0]).toMatchObject({ cobrada: true, ventaId: venta.id, editable: false });

    expect((await request(app).get(`/api/propietarios/${e.propietario.id}/compras`).set('Cookie', cookie)).status).toBe(403);
    expect((await request(app).get('/api/propietarios/999999/compras').set('Cookie', gestion)).status).toBe(404);
  });
});

describe('número de venta en la búsqueda', () => {
  it('reconoce los formatos habituales', () => {
    expect(leerNumeroVenta('12')).toBe(12);
    expect(leerNumeroVenta('#12')).toBe(12);
    expect(leerNumeroVenta('N.º 000012')).toBe(12);
    expect(leerNumeroVenta('1020304050')).toBeNull();
    expect(leerNumeroVenta('laura')).toBeNull();
    expect(leerNumeroVenta('0')).toBeNull();
  });
});
