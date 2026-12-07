import { existsSync } from 'node:fs';
import { readdir, rm } from 'node:fs/promises';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { CARPETA_IMAGENES_CATALOGO } from '../src/config/multer.js';
import { prisma } from '../src/config/prisma.js';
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

function sesionGestor() {
  return crearSesionConPermisos(app, ['catalogo.ver', 'paquetes.gestionar'], 'paquetes@prueba.test');
}

async function crearServicios() {
  const crear = (nombre: string, precio: string, activo = true) =>
    prisma.servicio.create({ data: { nombre, precio, activo } });
  return {
    bano: await crear('Baño', '30000.10'),
    peluqueria: await crear('Peluquería', '45000.20'),
    unas: await crear('Corte de uñas', '10000.00'),
    inactivo: await crear('Tintura', '60000.00', false),
  };
}

type Servicios = Awaited<ReturnType<typeof crearServicios>>;

function datosPaquete(servicios: Servicios, cambios: Record<string, unknown> = {}) {
  return {
    nombre: 'Todo el paquete',
    descripcion: 'Baño y peluquería',
    precio: 65000,
    activo: true,
    visiblePublico: true,
    servicioIds: [servicios.bano.id, servicios.peluqueria.id],
    ...cambios,
  };
}

async function crearPaqueteApi(cookie: string, datos: Record<string, unknown>) {
  const respuesta = await request(app).post('/api/paquetes').set('Cookie', cookie).send(datos);
  expect(respuesta.status).toBe(201);
  return respuesta.body as { id: number };
}

type DetalleValidacion = { campo: string; mensaje: string };
type Nombrado = { nombre: string };

function subirImagen(cookie: string, id: number, contenido: Buffer, nombre: string, tipo: string) {
  return request(app)
    .post(`/api/paquetes/${id}/imagen`)
    .set('Cookie', cookie)
    .attach('imagen', contenido, { filename: nombre, contentType: tipo });
}

async function imagenesGuardadas(): Promise<string[]> {
  return existsSync(CARPETA_IMAGENES_CATALOGO) ? readdir(CARPETA_IMAGENES_CATALOGO) : [];
}

describe('Permisos de paquetes', () => {
  it('exige sesión y catalogo.ver para consultar', async () => {
    expect((await request(app).get('/api/paquetes')).status).toBe(401);
    const cookie = await crearSesionConPermisos(app, ['paquetes.gestionar'], 'sin-ver@prueba.test');
    expect((await request(app).get('/api/paquetes').set('Cookie', cookie)).status).toBe(403);
  });

  it('con catalogo.ver (y aun con servicios.gestionar) consulta pero no gestiona paquetes', async () => {
    const servicios = await crearServicios();
    const paquete = await crearPaqueteApi(await sesionGestor(), datosPaquete(servicios));
    const lector = await crearSesionConPermisos(app, ['catalogo.ver', 'servicios.gestionar'], 'lector@prueba.test');

    expect((await request(app).get('/api/paquetes').set('Cookie', lector)).status).toBe(200);
    expect((await request(app).get(`/api/paquetes/${paquete.id}`).set('Cookie', lector)).status).toBe(200);

    const intentos = await Promise.all([
      request(app).post('/api/paquetes').set('Cookie', lector).send(datosPaquete(servicios, { nombre: 'Otro' })),
      request(app).put(`/api/paquetes/${paquete.id}`).set('Cookie', lector).send(datosPaquete(servicios)),
      request(app).patch(`/api/paquetes/${paquete.id}/estado`).set('Cookie', lector).send({ activo: false }),
      subirImagen(lector, paquete.id, PNG, 'foto.png', 'image/png'),
      request(app).delete(`/api/paquetes/${paquete.id}/imagen`).set('Cookie', lector),
    ]);
    expect(intentos.map((respuesta) => respuesta.status)).toEqual([403, 403, 403, 403, 403]);
    expect(await imagenesGuardadas()).toEqual([]);
  });
});

describe('Creación de paquetes', () => {
  it('crea el paquete con sus servicios y calcula el comparativo sin errores de decimales', async () => {
    const cookie = await sesionGestor();
    const servicios = await crearServicios();
    const respuesta = await request(app).post('/api/paquetes').set('Cookie', cookie).send(datosPaquete(servicios));

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({
      nombre: 'Todo el paquete',
      precio: 65000,
      imagenUrl: null,
      activo: true,
      visiblePublico: true,
      tieneServiciosInactivos: false,
      comparativo: { sumaIndividual: 75000.3, ahorro: 10000.3, porcentajeAhorro: 13.3 },
    });
    expect(respuesta.body.servicios.map((s: Nombrado) => s.nombre)).toEqual(['Baño', 'Peluquería']);
  });

  it('permite un precio mayor que la suma y reporta ahorro negativo', async () => {
    const cookie = await sesionGestor();
    const servicios = await crearServicios();
    const respuesta = await request(app)
      .post('/api/paquetes')
      .set('Cookie', cookie)
      .send(datosPaquete(servicios, { precio: 80000 }));
    expect(respuesta.status).toBe(201);
    expect(respuesta.body.comparativo.ahorro).toBe(-4999.7);
  });

  it('valida nombre, precio, mínimo de servicios, repetidos y campos no permitidos', async () => {
    const cookie = await sesionGestor();
    const servicios = await crearServicios();
    const casos: Array<[Record<string, unknown>, string, string]> = [
      [{ nombre: 'ab' }, 'nombre', 'al menos 3'],
      [{ precio: 0 }, 'precio', 'mayor que cero'],
      [{ precio: 10.555 }, 'precio', '2 decimales'],
      [{ servicioIds: undefined }, 'servicioIds', 'obligatoria'],
      [{ servicioIds: [] }, 'servicioIds', 'al menos 2'],
      [{ servicioIds: [servicios.bano.id] }, 'servicioIds', 'al menos 2'],
      [{ servicioIds: [servicios.bano.id, servicios.bano.id] }, 'servicioIds', 'repetir'],
      [{ activo: 'si' }, 'activo', 'verdadero o falso'],
      [{ comparativo: {} }, 'general', 'Campo no permitido'],
    ];
    for (const [cambios, campo, fragmento] of casos) {
      const respuesta = await request(app)
        .post('/api/paquetes')
        .set('Cookie', cookie)
        .send(datosPaquete(servicios, cambios));
      expect(respuesta.status, fragmento).toBe(400);
      const detalle = (respuesta.body.detalles as DetalleValidacion[]).find((item) => item.campo === campo);
      expect(detalle?.mensaje, JSON.stringify(cambios)).toContain(fragmento);
    }
    expect(await prisma.paquete.count()).toBe(0);
  });

  it('rechaza servicios inexistentes (400) e inactivos (409) sin guardar nada', async () => {
    const cookie = await sesionGestor();
    const servicios = await crearServicios();

    const inexistente = await request(app)
      .post('/api/paquetes')
      .set('Cookie', cookie)
      .send(datosPaquete(servicios, { servicioIds: [servicios.bano.id, 999999] }));
    expect(inexistente.status).toBe(400);
    expect(inexistente.body.detalles[0].campo).toBe('servicioIds');

    const inactivo = await request(app)
      .post('/api/paquetes')
      .set('Cookie', cookie)
      .send(datosPaquete(servicios, { servicioIds: [servicios.bano.id, servicios.inactivo.id] }));
    expect(inactivo.status).toBe(409);
    expect(inactivo.body.mensaje).toContain('«Tintura»');

    expect(await prisma.paquete.count()).toBe(0);
    expect(await prisma.paqueteServicio.count()).toBe(0);
  });

  it('impide nombres repetidos sin distinguir mayúsculas, al crear y al editar', async () => {
    const cookie = await sesionGestor();
    const servicios = await crearServicios();
    await crearPaqueteApi(cookie, datosPaquete(servicios));
    const otro = await crearPaqueteApi(cookie, datosPaquete(servicios, { nombre: 'Paquete básico' }));

    const duplicado = await request(app)
      .post('/api/paquetes')
      .set('Cookie', cookie)
      .send(datosPaquete(servicios, { nombre: '  TODO EL PAQUETE ' }));
    expect(duplicado.status).toBe(409);
    expect(duplicado.body.codigo).toBe('NOMBRE_DUPLICADO');

    const edicion = await request(app)
      .put(`/api/paquetes/${otro.id}`)
      .set('Cookie', cookie)
      .send(datosPaquete(servicios));
    expect(edicion.status).toBe(409);
  });
});

describe('Edición, listado y estado', () => {
  it('actualiza datos y reemplaza la lista de servicios', async () => {
    const cookie = await sesionGestor();
    const servicios = await crearServicios();
    const paquete = await crearPaqueteApi(cookie, datosPaquete(servicios));

    const respuesta = await request(app)
      .put(`/api/paquetes/${paquete.id}`)
      .set('Cookie', cookie)
      .send(
        datosPaquete(servicios, {
          precio: 35000,
          visiblePublico: false,
          descripcion: '',
          servicioIds: [servicios.unas.id, servicios.bano.id],
        }),
      );
    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toMatchObject({ precio: 35000, visiblePublico: false, descripcion: null });
    expect(respuesta.body.servicios.map((s: Nombrado) => s.nombre)).toEqual(['Baño', 'Corte de uñas']);
    expect(await prisma.paqueteServicio.count({ where: { paqueteId: paquete.id } })).toBe(2);
  });

  it('una edición rechazada no altera los servicios guardados', async () => {
    const cookie = await sesionGestor();
    const servicios = await crearServicios();
    const paquete = await crearPaqueteApi(cookie, datosPaquete(servicios));

    const respuesta = await request(app)
      .put(`/api/paquetes/${paquete.id}`)
      .set('Cookie', cookie)
      .send(datosPaquete(servicios, { servicioIds: [servicios.unas.id, servicios.inactivo.id] }));
    expect(respuesta.status).toBe(409);

    const ids = (await prisma.paqueteServicio.findMany({ where: { paqueteId: paquete.id } })).map((r) => r.servicioId);
    expect(ids.sort()).toEqual([servicios.bano.id, servicios.peluqueria.id].sort());
  });

  it('lista con búsqueda, filtros, orden y paginación incluyendo los servicios', async () => {
    const cookie = await sesionGestor();
    const servicios = await crearServicios();
    await crearPaqueteApi(cookie, datosPaquete(servicios, { nombre: 'Básico', precio: 20000, descripcion: 'Rápido' }));
    await crearPaqueteApi(cookie, datosPaquete(servicios, { nombre: 'Premium', precio: 70000, visiblePublico: false }));
    await crearPaqueteApi(cookie, datosPaquete(servicios, { nombre: 'Temporada', precio: 50000, activo: false }));

    async function nombres(query: Record<string, string>) {
      const respuesta = await request(app).get('/api/paquetes').query(query).set('Cookie', cookie);
      expect(respuesta.status).toBe(200);
      for (const paquete of respuesta.body.datos) expect(paquete.servicios).toHaveLength(2);
      return respuesta.body.datos.map((p: Nombrado) => p.nombre) as string[];
    }

    expect(await nombres({})).toEqual(['Básico', 'Premium', 'Temporada']);
    expect(await nombres({ busqueda: 'rápido' })).toEqual(['Básico']);
    expect(await nombres({ activo: 'false' })).toEqual(['Temporada']);
    expect(await nombres({ visiblePublico: 'false' })).toEqual(['Premium']);
    expect(await nombres({ orden: 'precio', direccion: 'desc' })).toEqual(['Premium', 'Temporada', 'Básico']);
    expect(await nombres({ porPagina: '2', pagina: '2' })).toEqual(['Temporada']);
    expect((await request(app).get('/api/paquetes').query({ activo: 'x' }).set('Cookie', cookie)).status).toBe(400);
  });

  it('si un servicio se desactiva: el paquete lo señala, permite desactivarse y no reactivarse', async () => {
    const cookie = await sesionGestor();
    const servicios = await crearServicios();
    const paquete = await crearPaqueteApi(cookie, datosPaquete(servicios));
    await prisma.servicio.update({ where: { id: servicios.bano.id }, data: { activo: false } });

    const detalle = await request(app).get(`/api/paquetes/${paquete.id}`).set('Cookie', cookie);
    expect(detalle.body).toMatchObject({ activo: true, tieneServiciosInactivos: true });
    expect(detalle.body.servicios).toHaveLength(2);

    const estado = (activo: boolean) =>
      request(app).patch(`/api/paquetes/${paquete.id}/estado`).set('Cookie', cookie).send({ activo });

    expect((await estado(false)).status).toBe(200);
    const reactivar = await estado(true);
    expect(reactivar.status).toBe(409);
    expect(reactivar.body.mensaje).toContain('«Baño»');

    await prisma.servicio.update({ where: { id: servicios.bano.id }, data: { activo: true } });
    expect((await estado(true)).body.activo).toBe(true);
  });

  it('no elimina paquetes físicamente y responde 404 si no existen', async () => {
    const cookie = await sesionGestor();
    const servicios = await crearServicios();
    const paquete = await crearPaqueteApi(cookie, datosPaquete(servicios));

    expect((await request(app).delete(`/api/paquetes/${paquete.id}`).set('Cookie', cookie)).status).toBe(404);
    expect(await prisma.paquete.count()).toBe(1);
    expect((await request(app).get('/api/paquetes/999999').set('Cookie', cookie)).status).toBe(404);
    expect(
      (await request(app).put('/api/paquetes/999999').set('Cookie', cookie).send(datosPaquete(servicios))).status,
    ).toBe(404);
  });
});

describe('Imagen del paquete', () => {
  it('sube, reemplaza y elimina la imagen limpiando los archivos', async () => {
    const cookie = await sesionGestor();
    const paquete = await crearPaqueteApi(cookie, datosPaquete(await crearServicios()));

    const primera = await subirImagen(cookie, paquete.id, PNG, 'foto.png', 'image/png');
    expect(primera.status).toBe(201);
    const url = primera.body.paquete.imagenUrl as string;
    expect(url).toMatch(/^\/uploads\/catalogo\/paquete-\d+-[0-9a-f-]{36}\.png$/);
    expect((await request(app).get(url)).status).toBe(200);

    const segunda = await subirImagen(cookie, paquete.id, PNG, 'otra.png', 'image/png');
    expect(segunda.status).toBe(200);
    expect(await imagenesGuardadas()).toHaveLength(1);

    const borrada = await request(app).delete(`/api/paquetes/${paquete.id}/imagen`).set('Cookie', cookie);
    expect(borrada.body.imagenUrl).toBeNull();
    expect(await imagenesGuardadas()).toEqual([]);
  });

  it('rechaza contenido falso (415) y paquetes inexistentes (404)', async () => {
    const cookie = await sesionGestor();
    const paquete = await crearPaqueteApi(cookie, datosPaquete(await crearServicios()));
    const falsa = await subirImagen(cookie, paquete.id, Buffer.from('no soy imagen'), 'falsa.png', 'image/png');
    expect(falsa.status).toBe(415);
    expect((await subirImagen(cookie, 999999, PNG, 'foto.png', 'image/png')).status).toBe(404);
    expect(await imagenesGuardadas()).toEqual([]);
  });
});
