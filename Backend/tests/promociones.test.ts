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

function sesionGestor() {
  return crearSesionConPermisos(app, ['catalogo.ver', 'promociones.gestionar'], 'promos@prueba.test');
}

async function crearItems() {
  const servicio = await prisma.servicio.create({ data: { nombre: 'Baño', precio: '30000' } });
  const servicioInactivo = await prisma.servicio.create({ data: { nombre: 'Tintura', precio: '60000', activo: false } });
  const paquete = await prisma.paquete.create({ data: { nombre: 'Todo el paquete', precio: '65000' } });
  const categoria = await prisma.categoriaProducto.create({ data: { nombre: 'Shampoo' } });
  const producto = await prisma.producto.create({
    data: { categoriaId: categoria.id, nombre: 'Champú avena', precioVenta: '18000' },
  });
  return { servicio, servicioInactivo, paquete, producto };
}

type Items = Awaited<ReturnType<typeof crearItems>>;

function datosPromocion(items: Items, cambios: Record<string, unknown> = {}) {
  return {
    nombre: 'Baño con descuento',
    descripcion: 'Promoción de temporada',
    tipoDescuento: 'PORCENTAJE',
    valor: 20,
    aplicaA: 'SERVICIO',
    referenciaId: items.servicio.id,
    fechaInicio: null,
    fechaFin: null,
    activo: true,
    visiblePublico: true,
    ...cambios,
  };
}

function crear(cookie: string, datos: Record<string, unknown>) {
  return request(app).post('/api/promociones').set('Cookie', cookie).send(datos);
}

async function crearOk(cookie: string, datos: Record<string, unknown>) {
  const respuesta = await crear(cookie, datos);
  expect(respuesta.status, JSON.stringify(respuesta.body)).toBe(201);
  return respuesta.body as { id: number };
}

type DetalleValidacion = { campo: string; mensaje: string };
type Nombrado = { nombre: string };

async function esperarError(cookie: string, datos: Record<string, unknown>, campo: string, fragmento: string) {
  const respuesta = await crear(cookie, datos);
  expect(respuesta.status, fragmento).toBe(400);
  const detalle = (respuesta.body.detalles as DetalleValidacion[]).find((item) => item.campo === campo);
  expect(detalle?.mensaje, JSON.stringify(respuesta.body.detalles)).toContain(fragmento);
}

describe('Permisos de promociones', () => {
  it('exige sesión y catalogo.ver para consultar', async () => {
    expect((await request(app).get('/api/promociones')).status).toBe(401);
    const cookie = await crearSesionConPermisos(app, ['promociones.gestionar'], 'sin-ver@prueba.test');
    expect((await request(app).get('/api/promociones').set('Cookie', cookie)).status).toBe(403);
  });

  it('sin promociones.gestionar consulta pero no gestiona', async () => {
    const items = await crearItems();
    const promocion = await crearOk(await sesionGestor(), datosPromocion(items));
    const lector = await crearSesionConPermisos(app, ['catalogo.ver', 'paquetes.gestionar'], 'lector@prueba.test');

    expect((await request(app).get('/api/promociones').set('Cookie', lector)).status).toBe(200);
    expect((await request(app).get(`/api/promociones/${promocion.id}`).set('Cookie', lector)).status).toBe(200);
    const intentos = await Promise.all([
      crear(lector, datosPromocion(items)),
      request(app).put(`/api/promociones/${promocion.id}`).set('Cookie', lector).send(datosPromocion(items)),
      request(app).patch(`/api/promociones/${promocion.id}/estado`).set('Cookie', lector).send({ activo: false }),
    ]);
    expect(intentos.map((respuesta) => respuesta.status)).toEqual([403, 403, 403]);
    expect(await prisma.promocion.count()).toBe(1);
  });
});

describe('Validaciones por tipo', () => {
  it('porcentaje: obligatorio, mayor que 0 y hasta 100', async () => {
    const cookie = await sesionGestor();
    const items = await crearItems();
    await esperarError(cookie, datosPromocion(items, { valor: null }), 'valor', 'obligatorio');
    await esperarError(cookie, datosPromocion(items, { valor: 0 }), 'valor', 'mayor que cero');
    await esperarError(cookie, datosPromocion(items, { valor: -5 }), 'valor', 'mayor que cero');
    await esperarError(cookie, datosPromocion(items, { valor: 100.5 }), 'valor', 'mayor que 100');
    await esperarError(cookie, datosPromocion(items, { valor: 10.123 }), 'valor', '2 decimales');
    await crearOk(cookie, datosPromocion(items, { valor: 100 }));
  });

  it('precio fijo: positivo y sobre un ítem concreto', async () => {
    const cookie = await sesionGestor();
    const items = await crearItems();
    const base = { tipoDescuento: 'PRECIO_FIJO' };
    await esperarError(cookie, datosPromocion(items, { ...base, valor: 0 }), 'valor', 'mayor que cero');
    await esperarError(cookie, datosPromocion(items, { ...base, valor: undefined }), 'valor', 'obligatorio');
    await esperarError(
      cookie,
      datosPromocion(items, { ...base, valor: 1000, aplicaA: 'GENERAL', referenciaId: null }),
      'aplicaA',
      'porcentaje',
    );
    await crearOk(cookie, datosPromocion(items, { ...base, valor: 25000 }));
  });

  it('2x1: no lleva valor, se guarda 0 y la API devuelve null', async () => {
    const cookie = await sesionGestor();
    const items = await crearItems();
    const base = { tipoDescuento: 'DOS_POR_UNO' };
    await esperarError(cookie, datosPromocion(items, { ...base, valor: 10 }), 'valor', 'no lleva valor');
    await esperarError(
      cookie,
      datosPromocion(items, { ...base, valor: null, aplicaA: 'GENERAL', referenciaId: null }),
      'aplicaA',
      'porcentaje',
    );

    const respuesta = await crear(cookie, datosPromocion(items, { ...base, valor: undefined }));
    expect(respuesta.status).toBe(201);
    expect(respuesta.body.valor).toBeNull();
    const guardada = await prisma.promocion.findUniqueOrThrow({ where: { id: respuesta.body.id } });
    expect(guardada.valor.toNumber()).toBe(0);

    const detalle = await request(app).get(`/api/promociones/${respuesta.body.id}`).set('Cookie', cookie);
    expect(detalle.body.ejemplo).toEqual({ cantidad: 2, subtotal: 60000, descuento: 30000, total: 30000 });
  });

  it('exige el ítem según el alcance y no admite campos extra', async () => {
    const cookie = await sesionGestor();
    const items = await crearItems();
    await esperarError(cookie, datosPromocion(items, { referenciaId: null }), 'referenciaId', 'Selecciona');
    await esperarError(cookie, datosPromocion(items, { aplicaA: 'GENERAL' }), 'referenciaId', 'no lleva');
    await esperarError(cookie, datosPromocion(items, { aplicaA: 'TIENDA' }), 'aplicaA', 'alcance');
    await esperarError(cookie, datosPromocion(items, { nombre: 'ab' }), 'nombre', 'al menos 3');
    await esperarError(cookie, datosPromocion(items, { imagenUrl: 'x' }), 'general', 'Campo no permitido');
    expect(await prisma.promocion.count()).toBe(0);
  });
});

describe('Validación de fechas', () => {
  it('rechaza formatos inválidos, días inexistentes y fin anterior al inicio', async () => {
    const cookie = await sesionGestor();
    const items = await crearItems();
    await esperarError(cookie, datosPromocion(items, { fechaInicio: '05/12/2026' }), 'fechaInicio', 'AAAA-MM-DD');
    await esperarError(cookie, datosPromocion(items, { fechaFin: '2026-02-30' }), 'fechaFin', 'válida');
    await esperarError(
      cookie,
      datosPromocion(items, { fechaInicio: '2026-12-10', fechaFin: '2026-12-09' }),
      'fechaFin',
      'anterior',
    );
  });

  it('acepta un solo día, solo inicio o solo fin, y las devuelve igual', async () => {
    const cookie = await sesionGestor();
    const items = await crearItems();
    const casos = [
      { fechaInicio: '2026-12-10', fechaFin: '2026-12-10' },
      { fechaInicio: '2026-12-10', fechaFin: null },
      { fechaInicio: null, fechaFin: '2026-12-10' },
    ];
    for (const fechas of casos) {
      const respuesta = await crear(cookie, datosPromocion(items, fechas));
      expect(respuesta.status).toBe(201);
      expect(respuesta.body).toMatchObject(fechas);
    }
  });
});

describe('Ítems asociados', () => {
  it('acepta servicio, paquete, producto y alcance general', async () => {
    const cookie = await sesionGestor();
    const items = await crearItems();
    const casos: Array<[string, number | null, string | null, number | null]> = [
      ['SERVICIO', items.servicio.id, 'Baño', 30000],
      ['PAQUETE', items.paquete.id, 'Todo el paquete', 65000],
      ['PRODUCTO', items.producto.id, 'Champú avena', 18000],
      ['GENERAL', null, null, null],
    ];
    for (const [aplicaA, referenciaId, nombre, precio] of casos) {
      const respuesta = await crear(cookie, datosPromocion(items, { aplicaA, referenciaId }));
      expect(respuesta.status, aplicaA).toBe(201);
      expect(respuesta.body.item?.nombre ?? null).toBe(nombre);
      expect(respuesta.body.item?.precio ?? null).toBe(precio);
      expect(respuesta.body).toMatchObject({ itemInactivo: false, vigente: true, estadoVigencia: 'VIGENTE' });
    }
  });

  it('rechaza ítems inexistentes (400) e inactivos (409)', async () => {
    const cookie = await sesionGestor();
    const items = await crearItems();
    for (const aplicaA of ['SERVICIO', 'PAQUETE', 'PRODUCTO']) {
      await esperarError(cookie, datosPromocion(items, { aplicaA, referenciaId: 999999 }), 'referenciaId', 'no existe');
    }
    const inactivo = await crear(cookie, datosPromocion(items, { referenciaId: items.servicioInactivo.id }));
    expect(inactivo.status).toBe(409);
    expect(inactivo.body.mensaje).toContain('«Tintura»');
    expect(await prisma.promocion.count()).toBe(0);
  });

  it('si el ítem se desactiva: deja de ser vigente, permite desactivarla y no reactivarla', async () => {
    const cookie = await sesionGestor();
    const items = await crearItems();
    const promocion = await crearOk(cookie, datosPromocion(items));
    await prisma.servicio.update({ where: { id: items.servicio.id }, data: { activo: false } });

    const detalle = await request(app).get(`/api/promociones/${promocion.id}`).set('Cookie', cookie);
    expect(detalle.body).toMatchObject({ activo: true, itemInactivo: true, vigente: false });

    const estado = (activo: boolean) =>
      request(app).patch(`/api/promociones/${promocion.id}/estado`).set('Cookie', cookie).send({ activo });
    expect((await estado(false)).status).toBe(200);
    expect((await estado(true)).status).toBe(409);
    await prisma.servicio.update({ where: { id: items.servicio.id }, data: { activo: true } });
    expect((await estado(true)).body.activo).toBe(true);
  });
});

describe('Edición, listado y borrado lógico', () => {
  it('edita tipo, ítem y fechas', async () => {
    const cookie = await sesionGestor();
    const items = await crearItems();
    const promocion = await crearOk(cookie, datosPromocion(items));

    const respuesta = await request(app)
      .put(`/api/promociones/${promocion.id}`)
      .set('Cookie', cookie)
      .send(
        datosPromocion(items, {
          tipoDescuento: 'PRECIO_FIJO',
          valor: 50000,
          aplicaA: 'PAQUETE',
          referenciaId: items.paquete.id,
          fechaFin: '2999-01-01',
          visiblePublico: false,
        }),
      );
    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toMatchObject({
      tipoDescuento: 'PRECIO_FIJO',
      valor: 50000,
      item: { nombre: 'Todo el paquete' },
      fechaFin: '2999-01-01',
      visiblePublico: false,
    });

    const invalida = await request(app)
      .put(`/api/promociones/${promocion.id}`)
      .set('Cookie', cookie)
      .send(datosPromocion(items, { referenciaId: items.servicioInactivo.id }));
    expect(invalida.status).toBe(409);
    expect((await prisma.promocion.findUniqueOrThrow({ where: { id: promocion.id } })).aplicaA).toBe('PAQUETE');
  });

  it('filtra por vigencia, tipo, estado, visibilidad y búsqueda; ordena y pagina', async () => {
    const cookie = await sesionGestor();
    const items = await crearItems();
    await crearOk(cookie, datosPromocion(items, { nombre: 'Actual', descripcion: 'Aniversario' }));
    await crearOk(cookie, datosPromocion(items, { nombre: 'Futura', fechaInicio: '2999-01-01' }));
    await crearOk(cookie, datosPromocion(items, { nombre: 'Pasada', fechaFin: '2000-01-01', activo: false }));
    await crearOk(
      cookie,
      datosPromocion(items, { nombre: 'Rango', tipoDescuento: 'DOS_POR_UNO', valor: null, visiblePublico: false, fechaInicio: '2000-01-01', fechaFin: '2999-01-01' }),
    );

    async function nombres(query: Record<string, string>) {
      const respuesta = await request(app).get('/api/promociones').query(query).set('Cookie', cookie);
      expect(respuesta.status).toBe(200);
      return respuesta.body.datos.map((p: Nombrado) => p.nombre) as string[];
    }

    expect(await nombres({})).toEqual(['Actual', 'Futura', 'Pasada', 'Rango']);
    expect(await nombres({ vigencia: 'vigentes' })).toEqual(['Actual', 'Rango']);
    expect(await nombres({ vigencia: 'programadas' })).toEqual(['Futura']);
    expect(await nombres({ vigencia: 'vencidas' })).toEqual(['Pasada']);
    expect(await nombres({ vigencia: 'vigentes', busqueda: 'aniversario' })).toEqual(['Actual']);
    expect(await nombres({ tipo: 'DOS_POR_UNO' })).toEqual(['Rango']);
    expect(await nombres({ activo: 'false' })).toEqual(['Pasada']);
    expect(await nombres({ visiblePublico: 'false' })).toEqual(['Rango']);
    expect(await nombres({ direccion: 'desc', porPagina: '2' })).toEqual(['Rango', 'Pasada']);
    expect((await request(app).get('/api/promociones').query({ vigencia: 'x' }).set('Cookie', cookie)).status).toBe(400);
  });

  it('no elimina físicamente y responde 404 si no existe', async () => {
    const cookie = await sesionGestor();
    const items = await crearItems();
    const promocion = await crearOk(cookie, datosPromocion(items));
    expect((await request(app).delete(`/api/promociones/${promocion.id}`).set('Cookie', cookie)).status).toBe(404);
    expect(await prisma.promocion.count()).toBe(1);
    expect((await request(app).get('/api/promociones/999999').set('Cookie', cookie)).status).toBe(404);
    expect(
      (await request(app).put('/api/promociones/999999').set('Cookie', cookie).send(datosPromocion(items))).status,
    ).toBe(404);
  });
});
