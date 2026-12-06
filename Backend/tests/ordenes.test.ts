import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { crearSesionConPermisos, limpiarBaseDeDatos } from './helpers/fixtures.js';

beforeEach(async () => {
  await limpiarBaseDeDatos();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const FECHA = '2026-12-10T10:00:00-05:00';

function sesionOrdenes() {
  return crearSesionConPermisos(app, ['ordenes.gestionar'], 'ordenes@prueba.test');
}

async function crearEscenario() {
  const propietario = await prisma.propietario.create({
    data: { documento: '1020304050', nombreCompleto: 'Laura Gómez', telefono: '3001234567', direccion: 'Calle 10' },
  });
  const mascota = await prisma.mascota.create({
    data: { propietarioId: propietario.id, nombre: 'Rocky', especie: 'PERRO', esBravo: true },
  });
  const otraMascota = await prisma.mascota.create({
    data: { propietarioId: propietario.id, nombre: 'Misu', especie: 'GATO', consentimientoRuta: 'x.pdf' },
  });
  const servicio = (nombre: string, precio: string, activo = true) =>
    prisma.servicio.create({ data: { nombre, precio, activo } });
  const bano = await servicio('Baño', '30000');
  const unas = await servicio('Corte de uñas', '10000');
  const oidos = await servicio('Limpieza de oídos', '12000');
  const inactivo = await servicio('Tintura', '60000', false);
  const paquete = await prisma.paquete.create({
    data: { nombre: 'Spa', precio: '35000', servicios: { create: [{ servicioId: bano.id }, { servicioId: unas.id }] } },
  });
  const otroPaquete = await prisma.paquete.create({
    data: { nombre: 'Higiene', precio: '18000', servicios: { create: [{ servicioId: unas.id }, { servicioId: oidos.id }] } },
  });
  return { propietario, mascota, otraMascota, bano, unas, oidos, inactivo, paquete, otroPaquete };
}

type Escenario = Awaited<ReturnType<typeof crearEscenario>>;

function crearPromocion(datos: {
  tipoDescuento: 'PORCENTAJE' | 'PRECIO_FIJO' | 'DOS_POR_UNO';
  valor?: string;
  aplicaA: 'SERVICIO' | 'PAQUETE' | 'GENERAL';
  referenciaId?: number;
  fechaInicio?: string;
  fechaFin?: string;
  activo?: boolean;
}) {
  return prisma.promocion.create({
    data: {
      nombre: `Promo ${datos.tipoDescuento}`,
      tipoDescuento: datos.tipoDescuento,
      valor: datos.valor ?? '0',
      aplicaA: datos.aplicaA,
      referenciaId: datos.referenciaId ?? null,
      fechaInicio: datos.fechaInicio ? new Date(`${datos.fechaInicio}T00:00:00Z`) : null,
      fechaFin: datos.fechaFin ? new Date(`${datos.fechaFin}T00:00:00Z`) : null,
      activo: datos.activo ?? true,
    },
  });
}

type Item = { tipo: 'SERVICIO' | 'PAQUETE'; id: number; cantidad?: number; promocionId?: number | null };

const s = (id: number, extra: Partial<Item> = {}): Item => ({ tipo: 'SERVICIO', id, ...extra });
const p = (id: number, extra: Partial<Item> = {}): Item => ({ tipo: 'PAQUETE', id, ...extra });

function crear(cookie: string, mascotaId: number, items: Item[], extra: Record<string, unknown> = {}) {
  return request(app)
    .post('/api/ordenes')
    .set('Cookie', cookie)
    .send({ mascotaId, fechaAtencion: FECHA, items, ...extra });
}

async function crearOk(cookie: string, mascotaId: number, items: Item[], extra: Record<string, unknown> = {}) {
  const respuesta = await crear(cookie, mascotaId, items, extra);
  expect(respuesta.status, JSON.stringify(respuesta.body)).toBe(201);
  return respuesta.body as { id: number };
}

function editar(cookie: string, id: number, cuerpo: Record<string, unknown>) {
  return request(app).put(`/api/ordenes/${id}`).set('Cookie', cookie).send(cuerpo);
}

function cambiarEstado(cookie: string, id: number, estado: string) {
  return request(app).patch(`/api/ordenes/${id}/estado`).set('Cookie', cookie).send({ estado });
}

async function finalizar(cookie: string, id: number) {
  expect((await cambiarEstado(cookie, id, 'EN_PROCESO')).status).toBe(200);
  expect((await cambiarEstado(cookie, id, 'FINALIZADO')).status).toBe(200);
}

describe('Permisos de órdenes', () => {
  it('exige sesión y ordenes.gestionar en todos los endpoints', async () => {
    expect((await request(app).get('/api/ordenes')).status).toBe(401);
    const cookie = await crearSesionConPermisos(app, ['catalogo.ver', 'mascotas.gestionar'], 'otro@prueba.test');
    const respuestas = await Promise.all([
      request(app).get('/api/ordenes').set('Cookie', cookie),
      request(app).get('/api/ordenes/catalogo').set('Cookie', cookie),
      request(app).get('/api/ordenes/mascotas').set('Cookie', cookie),
      request(app).get('/api/ordenes/1').set('Cookie', cookie),
      request(app).post('/api/ordenes').set('Cookie', cookie).send({}),
      request(app).post('/api/ordenes/cotizar').set('Cookie', cookie).send({}),
      cambiarEstado(cookie, 1, 'CANCELADO'),
      editar(cookie, 1, {}),
    ]);
    expect(respuestas.map((respuesta) => respuesta.status)).toEqual(Array(8).fill(403));
  });

  it('con solo ordenes.gestionar puede buscar mascotas y consultar el catálogo', async () => {
    const cookie = await sesionOrdenes();
    const e = await crearEscenario();
    await crearPromocion({ tipoDescuento: 'PORCENTAJE', valor: '10', aplicaA: 'GENERAL' });
    await crearPromocion({ tipoDescuento: 'PORCENTAJE', valor: '10', aplicaA: 'GENERAL', fechaFin: '2000-01-01' });

    const mascotas = await request(app).get('/api/ordenes/mascotas').query({ busqueda: '1.020' }).set('Cookie', cookie);
    expect(mascotas.body.map((m: { nombre: string }) => m.nombre)).toEqual(['Misu', 'Rocky']);
    expect(mascotas.body[1]).toMatchObject({ esBravo: true, tieneConsentimiento: false });

    const catalogo = await request(app).get('/api/ordenes/catalogo').query({ fechaAtencion: FECHA }).set('Cookie', cookie);
    expect(catalogo.body.servicios.map((x: { id: number }) => x.id)).not.toContain(e.inactivo.id);
    expect(catalogo.body.paquetes).toHaveLength(2);
    expect(catalogo.body.promociones).toHaveLength(1);
  });
});

describe('Creación y cálculo de totales', () => {
  it('calcula en el servidor, registra al usuario y marca consentimiento faltante sin bloquear', async () => {
    const cookie = await sesionOrdenes();
    const e = await crearEscenario();
    const respuesta = await crear(cookie, e.mascota.id, [s(e.oidos.id), p(e.paquete.id)], { observaciones: ' Nervioso ' });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({
      estado: 'PENDIENTE',
      observaciones: 'Nervioso',
      faltaConsentimiento: true,
      mascota: { nombre: 'Rocky', esBravo: true },
      propietario: { documento: '1020304050' },
      subtotal: 47000,
      descuentoTotal: 0,
      total: 47000,
    });
    expect(respuesta.body.items[1].descripcion).toBe('Spa');
    expect(respuesta.body.items[1].incluye.map((x: { nombre: string }) => x.nombre)).toEqual(['Baño', 'Corte de uñas']);
    expect(respuesta.body.registradaPor.nombreCompleto).toBeTruthy();
  });

  it('aplica porcentaje, precio fijo, 2x1 y general, uno por línea', async () => {
    const cookie = await sesionOrdenes();
    const e = await crearEscenario();
    const porcentaje = await crearPromocion({ tipoDescuento: 'PORCENTAJE', valor: '20', aplicaA: 'SERVICIO', referenciaId: e.bano.id });
    const fijo = await crearPromocion({ tipoDescuento: 'PRECIO_FIJO', valor: '8000', aplicaA: 'SERVICIO', referenciaId: e.oidos.id });
    const dosPorUno = await crearPromocion({ tipoDescuento: 'DOS_POR_UNO', aplicaA: 'SERVICIO', referenciaId: e.unas.id });
    const general = await crearPromocion({ tipoDescuento: 'PORCENTAJE', valor: '10', aplicaA: 'GENERAL' });

    const respuesta = await crear(cookie, e.mascota.id, [
      s(e.bano.id, { promocionId: porcentaje.id }),
      s(e.oidos.id, { promocionId: fijo.id }),
      s(e.unas.id, { cantidad: 3, promocionId: dosPorUno.id }),
    ]);
    expect(respuesta.status).toBe(201);
    expect(respuesta.body.items.map((i: { descuento: number }) => i.descuento)).toEqual([6000, 4000, 10000]);
    expect(respuesta.body).toMatchObject({ subtotal: 72000, descuentoTotal: 20000, total: 52000 });

    const conGeneral = await crear(cookie, e.mascota.id, [p(e.paquete.id, { promocionId: general.id })]);
    expect(conGeneral.body).toMatchObject({ subtotal: 35000, descuentoTotal: 3500, total: 31500 });
  });

  it('rechaza promociones que no aplican, inactivas o fuera de la fecha de atención', async () => {
    const cookie = await sesionOrdenes();
    const e = await crearEscenario();
    const deOtro = await crearPromocion({ tipoDescuento: 'PORCENTAJE', valor: '10', aplicaA: 'SERVICIO', referenciaId: e.unas.id });
    const inactiva = await crearPromocion({ tipoDescuento: 'PORCENTAJE', valor: '10', aplicaA: 'GENERAL', activo: false });
    const rango = await crearPromocion({ tipoDescuento: 'PORCENTAJE', valor: '10', aplicaA: 'GENERAL', fechaInicio: '2026-12-10', fechaFin: '2026-12-10' });

    for (const promocionId of [deOtro.id, inactiva.id]) {
      expect((await crear(cookie, e.mascota.id, [s(e.bano.id, { promocionId })])).status).toBe(409);
    }
    expect((await crear(cookie, e.mascota.id, [s(e.bano.id, { promocionId: 999999 })])).status).toBe(400);

    const item = [s(e.bano.id, { promocionId: rango.id })];
    expect((await crear(cookie, e.mascota.id, item, { fechaAtencion: '2026-12-10T23:30:00-05:00' })).status).toBe(201);
    expect((await crear(cookie, e.mascota.id, item, { fechaAtencion: '2026-12-11T00:30:00-05:00' })).status).toBe(409);
  });

  it('no acepta precios ni totales del cliente y valida la entrada', async () => {
    const cookie = await sesionOrdenes();
    const e = await crearEscenario();
    const casos: Array<Record<string, unknown>> = [
      { total: 1 },
      { items: [{ ...s(e.bano.id), precioUnitario: 1 }] },
      { items: [] },
      { items: [s(e.bano.id, { cantidad: 0 })] },
      { items: [s(e.bano.id, { cantidad: 11 })] },
      { fechaAtencion: '2026-12-10' },
    ];
    for (const cambios of casos) {
      const respuesta = await crear(cookie, e.mascota.id, [s(e.bano.id)], cambios);
      expect(respuesta.status, JSON.stringify(cambios)).toBe(400);
    }
    expect(await prisma.ordenServicio.count()).toBe(0);
  });

  it('exige mascota existente y activa, e ítems existentes y activos', async () => {
    const cookie = await sesionOrdenes();
    const e = await crearEscenario();
    expect((await crear(cookie, 999999, [s(e.bano.id)])).status).toBe(400);
    expect((await crear(cookie, e.mascota.id, [s(999999)])).status).toBe(400);
    expect((await crear(cookie, e.mascota.id, [s(e.inactivo.id)])).status).toBe(409);
    await prisma.mascota.update({ where: { id: e.mascota.id }, data: { activo: false } });
    expect((await crear(cookie, e.mascota.id, [s(e.bano.id)])).status).toBe(409);
  });
});

describe('Cobros duplicados', () => {
  it('bloquea servicio incluido, paquetes solapados e ítems repetidos, también al cotizar y editar', async () => {
    const cookie = await sesionOrdenes();
    const e = await crearEscenario();
    const casos = [
      [p(e.paquete.id), s(e.bano.id)],
      [p(e.paquete.id), p(e.otroPaquete.id)],
      [s(e.bano.id), s(e.bano.id)],
    ];
    for (const items of casos) {
      const respuesta = await crear(cookie, e.mascota.id, items);
      expect(respuesta.status).toBe(409);
      expect(respuesta.body.codigo).toBe('COBRO_DUPLICADO');
      const cotizacion = await request(app).post('/api/ordenes/cotizar').set('Cookie', cookie).send({ items });
      expect(cotizacion.status).toBe(409);
    }
    expect(await prisma.ordenServicio.count()).toBe(0);

    const orden = await crearOk(cookie, e.mascota.id, [p(e.paquete.id), s(e.oidos.id)]);
    expect((await editar(cookie, orden.id, { items: [p(e.paquete.id), s(e.unas.id)] })).status).toBe(409);
    expect(await prisma.ordenDetalle.count({ where: { ordenId: orden.id } })).toBe(2);
  });
});

describe('Snapshot histórico y edición', () => {
  it('revisa duplicados contra lo que traía el paquete al registrarlo', async () => {
    const cookie = await sesionOrdenes();
    const e = await crearEscenario();
    const orden = await crearOk(cookie, e.mascota.id, [p(e.paquete.id)]);
    await prisma.paqueteServicio.deleteMany({ where: { paqueteId: e.paquete.id, servicioId: e.bano.id } });
    await prisma.paqueteServicio.create({ data: { paqueteId: e.paquete.id, servicioId: e.oidos.id } });

    expect((await editar(cookie, orden.id, { items: [p(e.paquete.id), s(e.bano.id)] })).status).toBe(409);
    expect((await editar(cookie, orden.id, { items: [p(e.paquete.id), s(e.oidos.id)] })).status).toBe(200);
  });

  it('los cambios posteriores de catálogo y promoción no alteran la orden', async () => {
    const cookie = await sesionOrdenes();
    const e = await crearEscenario();
    const promo = await crearPromocion({ tipoDescuento: 'PORCENTAJE', valor: '10', aplicaA: 'SERVICIO', referenciaId: e.bano.id });
    const orden = await crearOk(cookie, e.mascota.id, [s(e.bano.id, { promocionId: promo.id })]);

    await prisma.servicio.update({ where: { id: e.bano.id }, data: { precio: '99000', nombre: 'Baño nuevo', activo: false } });
    await prisma.promocion.update({ where: { id: promo.id }, data: { valor: '90', activo: false } });

    const detalle = await request(app).get(`/api/ordenes/${orden.id}`).set('Cookie', cookie);
    expect(detalle.body.items[0]).toMatchObject({ descripcion: 'Baño', precioUnitario: 30000, descuento: 3000 });

    // Editar observaciones y agregar un extra conserva lo congelado y usa el precio actual en lo nuevo.
    const editada = await editar(cookie, orden.id, {
      observaciones: 'Extra',
      items: [s(e.bano.id, { promocionId: promo.id }), s(e.oidos.id)],
    });
    expect(editada.status, JSON.stringify(editada.body)).toBe(200);
    expect(editada.body).toMatchObject({ observaciones: 'Extra', subtotal: 42000, descuentoTotal: 3000, total: 39000 });

    // Cambiar la cantidad obliga a recalcular, y la promoción ya no está disponible.
    expect((await editar(cookie, orden.id, { items: [s(e.bano.id, { cantidad: 2, promocionId: promo.id })] })).status).toBe(409);

    const sinPromo = await editar(cookie, orden.id, { items: [s(e.bano.id, { cantidad: 2 })] });
    expect(sinPromo.body).toMatchObject({ subtotal: 60000, descuentoTotal: 0 });
  });

  it('cotizar con ordenId respeta precios congelados y no guarda nada', async () => {
    const cookie = await sesionOrdenes();
    const e = await crearEscenario();
    const orden = await crearOk(cookie, e.mascota.id, [s(e.bano.id)]);
    await prisma.servicio.update({ where: { id: e.bano.id }, data: { precio: '50000' } });
    const cotizar = (cuerpo: Record<string, unknown>) =>
      request(app).post('/api/ordenes/cotizar').set('Cookie', cookie).send(cuerpo);

    expect((await cotizar({ ordenId: orden.id, items: [s(e.bano.id)] })).body.total).toBe(30000);
    expect((await cotizar({ items: [s(e.bano.id)] })).body.total).toBe(50000);
    expect(await prisma.ordenServicio.count()).toBe(1);
  });
});

describe('Estados', () => {
  it('avanza por la máquina de estados e impide reabrir o editar órdenes cerradas', async () => {
    const cookie = await sesionOrdenes();
    const e = await crearEscenario();
    const orden = await crearOk(cookie, e.mascota.id, [s(e.bano.id)]);

    expect((await cambiarEstado(cookie, orden.id, 'FINALIZADO')).status).toBe(409);
    const enProceso = await cambiarEstado(cookie, orden.id, 'EN_PROCESO');
    expect(enProceso.body).toMatchObject({ estado: 'EN_PROCESO', editable: true, faltaConsentimiento: true });
    expect((await editar(cookie, orden.id, { items: [s(e.bano.id), s(e.oidos.id)] })).status).toBe(200);
    expect((await cambiarEstado(cookie, orden.id, 'PENDIENTE')).status).toBe(409);

    const finalizada = await cambiarEstado(cookie, orden.id, 'FINALIZADO');
    expect(finalizada.body).toMatchObject({ editable: false, transiciones: [] });
    expect((await cambiarEstado(cookie, orden.id, 'CANCELADO')).status).toBe(409);
    expect((await editar(cookie, orden.id, { items: [s(e.bano.id)] })).status).toBe(409);

    const cancelada = await crearOk(cookie, e.mascota.id, [s(e.bano.id)]);
    expect((await cambiarEstado(cookie, cancelada.id, 'CANCELADO')).status).toBe(200);
    expect((await cambiarEstado(cookie, cancelada.id, 'EN_PROCESO')).status).toBe(409);
    expect((await cambiarEstado(cookie, cancelada.id, 'OTRO')).status).toBe(400);
    expect((await cambiarEstado(cookie, 999999, 'CANCELADO')).status).toBe(404);
  });

  it('no inicia la orden de una mascota inactiva, pero permite cancelarla', async () => {
    const cookie = await sesionOrdenes();
    const e = await crearEscenario();
    const orden = await crearOk(cookie, e.mascota.id, [s(e.bano.id)]);
    await prisma.mascota.update({ where: { id: e.mascota.id }, data: { activo: false } });
    expect((await cambiarEstado(cookie, orden.id, 'EN_PROCESO')).status).toBe(409);
    expect((await cambiarEstado(cookie, orden.id, 'CANCELADO')).status).toBe(200);
  });
});

describe('Listado e historial', () => {
  async function sembrar(cookie: string, e: Escenario) {
    const a = await crearOk(cookie, e.mascota.id, [s(e.bano.id)], { fechaAtencion: '2026-12-01T09:00:00-05:00' });
    const b = await crearOk(cookie, e.mascota.id, [s(e.oidos.id)], { fechaAtencion: '2026-12-03T23:00:00-05:00' });
    const c = await crearOk(cookie, e.otraMascota.id, [s(e.unas.id)], { fechaAtencion: '2026-12-05T09:00:00-05:00' });
    await finalizar(cookie, a.id);
    await finalizar(cookie, c.id);
    await cambiarEstado(cookie, b.id, 'CANCELADO');
    return { a: a.id, b: b.id, c: c.id };
  }

  it('filtra por búsqueda, estado, fechas, mascota y propietario en orden cronológico', async () => {
    const cookie = await sesionOrdenes();
    const e = await crearEscenario();
    const ids = await sembrar(cookie, e);
    async function listar(query: Record<string, string>) {
      const respuesta = await request(app).get('/api/ordenes').query(query).set('Cookie', cookie);
      expect(respuesta.status).toBe(200);
      return respuesta.body.datos.map((o: { id: number }) => o.id) as number[];
    }
    expect(await listar({})).toEqual([ids.c, ids.b, ids.a]);
    expect(await listar({ direccion: 'asc', porPagina: '2' })).toEqual([ids.a, ids.b]);
    expect(await listar({ busqueda: 'misu' })).toEqual([ids.c]);
    expect(await listar({ busqueda: 'laura' })).toHaveLength(3);
    expect(await listar({ busqueda: '1.020.304' })).toHaveLength(3);
    expect(await listar({ estado: 'CANCELADO' })).toEqual([ids.b]);
    expect(await listar({ desde: '2026-12-03', hasta: '2026-12-03' })).toEqual([ids.b]);
    expect(await listar({ mascotaId: String(e.mascota.id) })).toEqual([ids.b, ids.a]);
    expect(await listar({ propietarioId: String(e.propietario.id), busqueda: 'rocky' })).toEqual([ids.b, ids.a]);
    const invalido = await request(app).get('/api/ordenes').query({ desde: '2026-12-05', hasta: '2026-12-01' }).set('Cookie', cookie);
    expect(invalido.status).toBe(400);
  });

  it('entrega el historial por mascota y propietario sumando solo las finalizadas', async () => {
    const gestor = await sesionOrdenes();
    const e = await crearEscenario();
    const ids = await sembrar(gestor, e);
    const cookie = await crearSesionConPermisos(app, ['mascotas.gestionar', 'propietarios.gestionar'], 'fichas@prueba.test');

    const deMascota = await request(app).get(`/api/mascotas/${e.mascota.id}/historial`).set('Cookie', cookie);
    expect(deMascota.status).toBe(200);
    expect(deMascota.body.datos.map((o: { id: number }) => o.id)).toEqual([ids.b, ids.a]);
    expect(deMascota.body.resumen).toEqual({ finalizadas: 1, valorFinalizadas: 30000 });

    const dePropietario = await request(app)
      .get(`/api/propietarios/${e.propietario.id}/historial`)
      .query({ porPagina: 1 })
      .set('Cookie', cookie);
    expect(dePropietario.body.total).toBe(3);
    expect(dePropietario.body.datos).toHaveLength(1);
    expect(dePropietario.body.resumen).toEqual({ finalizadas: 2, valorFinalizadas: 40000 });

    expect((await request(app).get('/api/mascotas/999999/historial').set('Cookie', cookie)).status).toBe(404);
    expect((await request(app).get(`/api/mascotas/${e.mascota.id}/historial`).set('Cookie', gestor)).status).toBe(403);
    expect((await request(app).get(`/api/propietarios/${e.propietario.id}/historial`).set('Cookie', gestor)).status).toBe(403);
  });
});
