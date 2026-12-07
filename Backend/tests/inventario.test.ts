import { existsSync } from 'node:fs';
import { readdir, rm } from 'node:fs/promises';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { CARPETA_IMAGENES_CATALOGO } from '../src/config/multer.js';
import { prisma } from '../src/config/prisma.js';
import { calcularAlertas } from '../src/utils/inventario.js';
import { diaAFecha, diaDeNegocio } from '../src/utils/promociones.js';
import { crearSesionConPermisos, limpiarBaseDeDatos } from './helpers/fixtures.js';

const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('datos png de prueba'),
]);

beforeEach(async () => {
  await limpiarBaseDeDatos();
  await rm(CARPETA_IMAGENES_CATALOGO, { recursive: true, force: true });
});

afterAll(async () => {
  await rm(CARPETA_IMAGENES_CATALOGO, { recursive: true, force: true });
  await prisma.$disconnect();
});

// Mismos permisos de inventario que siembra el seed para cada perfil.
const sesionAdmin = () =>
  crearSesionConPermisos(app, ['categorias.gestionar', 'productos.ver', 'productos.gestionar'], 'admin@prueba.test');
const sesionRecepcion = () => crearSesionConPermisos(app, ['productos.ver'], 'recepcion@prueba.test');

// Día de calendario relativo a hoy en Colombia.
function dia(desplazamiento: number): string {
  const hoy = diaAFecha(diaDeNegocio());
  return new Date(hoy.getTime() + desplazamiento * 86_400_000).toISOString().slice(0, 10);
}

const crearCategoria = (nombre = 'Shampoo', activo = true) =>
  prisma.categoriaProducto.create({ data: { nombre, activo } });

function datosProducto(categoriaId: number, cambios: Record<string, unknown> = {}) {
  return {
    nombre: 'Champú de avena',
    categoriaId,
    descripcion: 'Para piel sensible',
    precioVenta: 18500,
    stockActual: 20,
    stockMinimo: 5,
    fechaVencimiento: null,
    ...cambios,
  };
}

function crearProducto(cookie: string, categoriaId: number, cambios: Record<string, unknown> = {}) {
  return request(app).post('/api/productos').set('Cookie', cookie).send(datosProducto(categoriaId, cambios));
}

async function crearProductoOk(cookie: string, categoriaId: number, cambios: Record<string, unknown> = {}) {
  const respuesta = await crearProducto(cookie, categoriaId, cambios);
  expect(respuesta.status, JSON.stringify(respuesta.body)).toBe(201);
  return respuesta.body as { id: number };
}

function editarProducto(cookie: string, id: number, categoriaId: number, cambios: Record<string, unknown> = {}) {
  const { stockActual: _omitido, ...base } = datosProducto(categoriaId);
  return request(app)
    .put(`/api/productos/${id}`)
    .set('Cookie', cookie)
    .send({ ...base, activo: true, visiblePublico: true, ...cambios });
}

const estado = (cookie: string, ruta: string, activo: boolean) =>
  request(app).patch(`${ruta}/estado`).set('Cookie', cookie).send({ activo });

describe('Permisos de inventario', () => {
  it('exige sesión y algún permiso de inventario', async () => {
    expect((await request(app).get('/api/productos')).status).toBe(401);
    const ajeno = await crearSesionConPermisos(app, ['catalogo.ver'], 'ajeno@prueba.test');
    expect((await request(app).get('/api/productos').set('Cookie', ajeno)).status).toBe(403);
    expect((await request(app).get('/api/categorias-productos').set('Cookie', ajeno)).status).toBe(403);
  });

  it('la recepción consulta pero no puede escribir productos ni categorías', async () => {
    const admin = await sesionAdmin();
    const categoria = await crearCategoria();
    const producto = await crearProductoOk(admin, categoria.id);
    const cookie = await sesionRecepcion();

    expect((await request(app).get('/api/productos').set('Cookie', cookie)).body.datos[0]).toMatchObject({
      precioVenta: 18500,
      stockActual: 20,
    });
    expect((await request(app).get(`/api/productos/${producto.id}`).set('Cookie', cookie)).status).toBe(200);
    expect((await request(app).get('/api/categorias-productos').set('Cookie', cookie)).status).toBe(200);

    const escrituras = await Promise.all([
      crearProducto(cookie, categoria.id, { nombre: 'Otro' }),
      editarProducto(cookie, producto.id, categoria.id, { precioVenta: 1 }),
      estado(cookie, `/api/productos/${producto.id}`, false),
      request(app).post(`/api/productos/${producto.id}/imagen`).set('Cookie', cookie),
      request(app).delete(`/api/productos/${producto.id}/imagen`).set('Cookie', cookie),
      request(app).post('/api/categorias-productos').set('Cookie', cookie).send({ nombre: 'Nueva' }),
      request(app).put(`/api/categorias-productos/${categoria.id}`).set('Cookie', cookie).send({ nombre: 'Nueva' }),
      estado(cookie, `/api/categorias-productos/${categoria.id}`, false),
    ]);
    expect(escrituras.map((r) => r.status)).toEqual(Array(8).fill(403));
  });

  it('oculta los inactivos a quien no gestiona productos, aunque los pida', async () => {
    const admin = await sesionAdmin();
    const categoria = await crearCategoria();
    const oculto = await crearProductoOk(admin, categoria.id, { activo: false });
    const cookie = await sesionRecepcion();
    const promos = await crearSesionConPermisos(app, ['promociones.gestionar'], 'promos@prueba.test');

    for (const sesion of [cookie, promos]) {
      const lista = await request(app).get('/api/productos').query({ activo: 'false' }).set('Cookie', sesion);
      expect(lista.status).toBe(200);
      expect(lista.body.total).toBe(0);
    }
    expect((await request(app).get(`/api/productos/${oculto.id}`).set('Cookie', cookie)).status).toBe(404);
    expect((await request(app).get(`/api/productos/${oculto.id}`).set('Cookie', promos)).status).toBe(403);
    expect((await request(app).get(`/api/productos/${oculto.id}`).set('Cookie', admin)).status).toBe(200);
    expect((await request(app).get('/api/productos').set('Cookie', admin)).body.total).toBe(1);
  });
});

describe('Categorías de productos', () => {
  it('hace el CRUD con nombre único, conteo, búsqueda y borrado lógico', async () => {
    const cookie = await sesionAdmin();
    const crear = (cuerpo: Record<string, unknown>) =>
      request(app).post('/api/categorias-productos').set('Cookie', cookie).send(cuerpo);
    const creada = await crear({ nombre: '  Juguetes ', descripcion: '' });
    expect(creada.status).toBe(201);
    expect(creada.body).toMatchObject({ nombre: 'Juguetes', descripcion: null, activo: true, totalProductos: 0 });

    const repetida = await crear({ nombre: 'JUGUETES' });
    expect(repetida.status).toBe(409);
    expect(repetida.body.codigo).toBe('NOMBRE_DUPLICADO');
    for (const cuerpo of [{}, { nombre: 'ab' }, { nombre: 'Válida', descripcion: 'x'.repeat(256) }, { nombre: 'Válida', otro: 1 }]) {
      expect((await crear(cuerpo)).status, JSON.stringify(cuerpo)).toBe(400);
    }

    const otra = await crear({ nombre: 'Collares', descripcion: 'Paseo' });
    const ruta = `/api/categorias-productos/${otra.body.id}`;
    expect((await request(app).put(ruta).set('Cookie', cookie).send({ nombre: 'juguetes' })).status).toBe(409);
    const editada = await request(app).put(ruta).set('Cookie', cookie).send({ nombre: 'collares', descripcion: 'Correas' });
    expect(editada.body).toMatchObject({ nombre: 'collares', descripcion: 'Correas' });

    await crearProductoOk(cookie, creada.body.id);
    expect((await estado(cookie, `/api/categorias-productos/${creada.body.id}`, false)).body.activo).toBe(false);

    const listar = async (query: Record<string, string>) =>
      (await request(app).get('/api/categorias-productos').query(query).set('Cookie', cookie)).body;
    expect((await listar({ activo: 'false', conConteo: 'true' })).datos[0]).toMatchObject({ totalProductos: 1 });
    expect((await listar({ busqueda: 'corr' })).total).toBe(1);
    expect((await listar({})).datos[0].totalProductos).toBeUndefined();
    expect(await prisma.categoriaProducto.count()).toBe(2);
    expect((await estado(cookie, '/api/categorias-productos/999999', true)).status).toBe(404);
  });
});

describe('CRUD de productos', () => {
  it('crea, consulta, edita conservando el stock omitido y desactiva sin borrar', async () => {
    const cookie = await sesionAdmin();
    const categoria = await crearCategoria();
    const { id } = await crearProductoOk(cookie, categoria.id, { fechaVencimiento: '2099-01-31' });

    const detalle = await request(app).get(`/api/productos/${id}`).set('Cookie', cookie);
    expect(detalle.body).toMatchObject({
      nombre: 'Champú de avena',
      categoria: { nombre: 'Shampoo', activo: true },
      precioVenta: 18500,
      fechaVencimiento: '2099-01-31',
      activo: true,
      visiblePublico: true,
      alertas: { sinStock: false, stockBajo: false, proximoAVencer: false, vencido: false },
    });

    await prisma.producto.update({ where: { id }, data: { stockActual: 7 } });
    const editado = await editarProducto(cookie, id, categoria.id, { precioVenta: 21000.5 });
    expect(editado.status, JSON.stringify(editado.body)).toBe(200);
    expect(editado.body).toMatchObject({ precioVenta: 21000.5, stockActual: 7, fechaVencimiento: null });
    expect((await editarProducto(cookie, id, categoria.id, { stockActual: 0 })).body.alertas.sinStock).toBe(true);

    expect((await estado(cookie, `/api/productos/${id}`, false)).body.activo).toBe(false);
    expect(await prisma.producto.count()).toBe(1);
    expect((await estado(cookie, '/api/productos/999999', true)).status).toBe(404);
  });

  it('valida la entrada y el nombre único', async () => {
    const cookie = await sesionAdmin();
    const categoria = await crearCategoria();
    const casos: Array<Record<string, unknown>> = [
      { nombre: 'ab' },
      { precioVenta: 0 },
      { precioVenta: -5 },
      { precioVenta: 10.123 },
      { precioVenta: '1000' },
      { stockActual: -1 },
      { stockActual: 1.5 },
      { stockMinimo: -1 },
      { stockActual: 1_000_001 },
      { stockActual: undefined },
      { fechaVencimiento: '31/01/2027' },
      { fechaVencimiento: '2027-02-30' },
      { categoriaId: 999999 },
      { imagenUrl: 'x.png' },
    ];
    for (const cambios of casos) {
      expect((await crearProducto(cookie, categoria.id, cambios)).status, JSON.stringify(cambios)).toBe(400);
    }
    expect(await prisma.producto.count()).toBe(0);

    await crearProductoOk(cookie, categoria.id);
    const repetido = await crearProducto(cookie, categoria.id, { nombre: 'CHAMPÚ DE AVENA' });
    expect(repetido.status).toBe(409);
    expect(repetido.body.codigo).toBe('NOMBRE_DUPLICADO');
    const otro = await crearProductoOk(cookie, categoria.id, { nombre: 'Talco' });
    expect((await editarProducto(cookie, otro.id, categoria.id, { nombre: 'champú de avena' })).status).toBe(409);
  });

  it('aplica las reglas de categoría inactiva', async () => {
    const cookie = await sesionAdmin();
    const activa = await crearCategoria();
    const inactiva = await crearCategoria('Antigua', false);
    expect((await crearProducto(cookie, inactiva.id)).status).toBe(409);

    const { id } = await crearProductoOk(cookie, activa.id);
    expect((await editarProducto(cookie, id, inactiva.id)).status).toBe(409);
    await prisma.categoriaProducto.update({ where: { id: activa.id }, data: { activo: false } });

    // Sigue editable y se puede desactivar, pero no reactivar mientras la categoría esté inactiva.
    expect((await editarProducto(cookie, id, activa.id, { precioVenta: 100 })).status).toBe(200);
    expect((await estado(cookie, `/api/productos/${id}`, false)).status).toBe(200);
    expect((await estado(cookie, `/api/productos/${id}`, true)).status).toBe(409);
    expect((await editarProducto(cookie, id, activa.id, { activo: true })).status).toBe(409);

    await prisma.categoriaProducto.update({ where: { id: activa.id }, data: { activo: true } });
    expect((await estado(cookie, `/api/productos/${id}`, true)).status).toBe(200);
  });
});

describe('Alertas, filtros y orden', () => {
  it('delimita vencido y próximo a vencer en los 30 días', () => {
    const instante = new Date('2026-12-05T12:00:00-05:00');
    const alertas = (fecha: string) =>
      calcularAlertas({ stockActual: 10, stockMinimo: 5, fechaVencimiento: diaAFecha(fecha) }, instante);
    expect(alertas('2026-12-04')).toMatchObject({ vencido: true, proximoAVencer: false });
    expect(alertas('2026-12-05')).toMatchObject({ vencido: false, proximoAVencer: true });
    expect(alertas('2027-01-04')).toMatchObject({ proximoAVencer: true });
    expect(alertas('2027-01-05')).toMatchObject({ vencido: false, proximoAVencer: false });
    expect(calcularAlertas({ stockActual: 5, stockMinimo: 5, fechaVencimiento: null })).toMatchObject({
      sinStock: false,
      stockBajo: true,
    });
  });

  it('filtra por alertas, búsqueda, categoría y visibilidad, y ordena', async () => {
    const cookie = await sesionAdmin();
    const shampoo = await crearCategoria();
    const juguetes = await crearCategoria('Juguetes');
    await crearProductoOk(cookie, shampoo.id, { nombre: 'Agotado', stockActual: 0, precioVenta: 4000 });
    await crearProductoOk(cookie, shampoo.id, { nombre: 'Escaso', stockActual: 5, fechaVencimiento: dia(-1) });
    await crearProductoOk(cookie, juguetes.id, { nombre: 'Pelota', fechaVencimiento: dia(30), descripcion: 'Goma' });
    await crearProductoOk(cookie, juguetes.id, { nombre: 'Soga', fechaVencimiento: dia(31), visiblePublico: false });

    async function nombres(query: Record<string, string>) {
      const respuesta = await request(app).get('/api/productos').query(query).set('Cookie', cookie);
      expect(respuesta.status, JSON.stringify(respuesta.body)).toBe(200);
      return respuesta.body.datos.map((p: { nombre: string }) => p.nombre) as string[];
    }
    expect(await nombres({ stockBajo: 'true' })).toEqual(['Agotado', 'Escaso']);
    expect(await nombres({ stockBajo: 'false' })).toEqual(['Pelota', 'Soga']);
    expect(await nombres({ sinStock: 'true' })).toEqual(['Agotado']);
    expect(await nombres({ vencidos: 'true' })).toEqual(['Escaso']);
    expect(await nombres({ vencidos: 'false' })).toEqual(['Agotado', 'Pelota', 'Soga']);
    expect(await nombres({ proximosAVencer: 'true' })).toEqual(['Pelota']);
    expect(await nombres({ proximosAVencer: 'false' })).toEqual(['Agotado', 'Escaso', 'Soga']);
    expect(await nombres({ busqueda: 'jugue' })).toEqual(['Pelota', 'Soga']);
    expect(await nombres({ busqueda: 'goma' })).toEqual(['Pelota']);
    expect(await nombres({ categoriaId: String(shampoo.id), busqueda: 'esca' })).toEqual(['Escaso']);
    expect(await nombres({ visiblePublico: 'false' })).toEqual(['Soga']);
    expect(await nombres({ orden: 'precio', porPagina: '1' })).toEqual(['Agotado']);
    expect(await nombres({ orden: 'vencimiento' })).toEqual(['Escaso', 'Pelota', 'Soga', 'Agotado']);
    expect((await request(app).get('/api/productos').query({ stockBajo: 'si' }).set('Cookie', cookie)).status).toBe(400);
  });
});

describe('Imagen de producto', () => {
  it('sube, reemplaza, rechaza contenido falso y elimina', async () => {
    const cookie = await sesionAdmin();
    const categoria = await crearCategoria();
    const { id } = await crearProductoOk(cookie, categoria.id);
    const subir = (contenido: Buffer) =>
      request(app)
        .post(`/api/productos/${id}/imagen`)
        .set('Cookie', cookie)
        .attach('imagen', contenido, { filename: 'foto.png', contentType: 'image/png' });
    const guardadas = async () => (existsSync(CARPETA_IMAGENES_CATALOGO) ? readdir(CARPETA_IMAGENES_CATALOGO) : []);

    expect((await subir(Buffer.from('no es una imagen'))).status).toBe(415);
    const primera = await subir(PNG);
    expect(primera.status).toBe(201);
    expect(primera.body.producto.imagenUrl).toMatch(/producto-\d+-[0-9a-f-]{36}\.png$/);
    expect((await subir(PNG)).status).toBe(200);
    expect(await guardadas()).toHaveLength(1);

    const sinImagen = await request(app).delete(`/api/productos/${id}/imagen`).set('Cookie', cookie);
    expect(sinImagen.body.imagenUrl).toBeNull();
    expect(await guardadas()).toHaveLength(0);
  });
});
