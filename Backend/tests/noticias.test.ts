import { existsSync } from 'node:fs';
import { readdir, rm } from 'node:fs/promises';
import request from 'supertest';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { CARPETA_IMAGENES_NOTICIAS, TAMANO_MAXIMO_IMAGEN_GALERIA } from '../src/config/multer.js';
import { prisma } from '../src/config/prisma.js';
import { almacenNoticiasPublicas, NOTICIAS_POR_VENTANA } from '../src/middlewares/rate-limit.middleware.js';
import { crearSesionConPermisos, limpiarBaseDeDatos } from './helpers/fixtures.js';

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('png noticia')]);

const DATOS = {
  titulo: '¿Cómo bañar a tu gato?',
  resumen: 'Consejos para un baño sin estrés.',
  contenido: 'Primer párrafo con consejos.\n\nSegundo párrafo con más detalles.',
};

interface Noticia {
  id: number;
  slug: string;
  fechaPublicacion: string;
  recomendacion: { tipo: string; id: number } | null;
}

let cookie: string;

beforeEach(async () => {
  await limpiarBaseDeDatos();
  await almacenNoticiasPublicas.resetAll();
  await rm(CARPETA_IMAGENES_NOTICIAS, { recursive: true, force: true });
  cookie = await crearSesionConPermisos(app, ['configuracion.gestionar'], 'admin-noticias@prueba.test');
});

afterEach(() => vi.useRealTimers());

afterAll(async () => {
  await rm(CARPETA_IMAGENES_NOTICIAS, { recursive: true, force: true });
  await prisma.$disconnect();
});

const enviar = (datos: Record<string, unknown>) => request(app).post('/api/noticias').set('Cookie', cookie).send(datos);

async function crear(cambios: Record<string, unknown> = {}): Promise<Noticia> {
  const respuesta = await enviar({ ...DATOS, ...cambios });
  expect(respuesta.status).toBe(201);
  return respuesta.body as Noticia;
}

const editar = (id: number, cambios: Record<string, unknown>) =>
  request(app)
    .put(`/api/noticias/${id}`)
    .set('Cookie', cookie)
    .send({ ...DATOS, ...cambios });

const subir = (id: number, contenido: Buffer = PNG) =>
  request(app)
    .post(`/api/noticias/${id}/imagen`)
    .set('Cookie', cookie)
    .attach('imagen_noticia', contenido, { filename: 'portada.png', contentType: 'image/png' });

const archivos = async (): Promise<string[]> =>
  existsSync(CARPETA_IMAGENES_NOTICIAS) ? readdir(CARPETA_IMAGENES_NOTICIAS) : [];

const publicas = async (query = '') => (await request(app).get(`/api/publico/noticias${query}`)).body;
const detalle = (slug: string) => request(app).get(`/api/publico/noticias/${slug}`);
const sitemap = async () => (await request(app).get('/sitemap.xml')).text;

const crearServicio = (cambios: Record<string, unknown> = {}) =>
  prisma.servicio.create({ data: { nombre: 'Baño', precio: 30000, ...cambios } });

describe('permisos y validación', () => {
  it('exige sesión y el permiso de configuración', async () => {
    expect((await request(app).get('/api/noticias')).status).toBe(401);
    const otra = await crearSesionConPermisos(app, ['fidelizacion.gestionar'], 'sin-permiso@prueba.test');
    expect((await request(app).get('/api/noticias').set('Cookie', otra)).status).toBe(403);
    expect((await request(app).get('/api/noticias/recomendables').set('Cookie', otra)).status).toBe(403);
    expect((await request(app).post('/api/noticias').set('Cookie', otra).send(DATOS)).status).toBe(403);
  });

  it.each([
    ['sin título', { titulo: '' }],
    ['sin contenido', { contenido: '' }],
    ['con fecha inválida', { fechaPublicacion: '2026-13-40' }],
    ['con dos recomendaciones', { recomendacion: [{ tipo: 'SERVICIO', id: 1 }] }],
    ['con un ítem inexistente', { recomendacion: { tipo: 'PRODUCTO', id: 99999 } }],
    ['con slug escrito a mano', { slug: 'mi-enlace' }],
  ])('rechaza una noticia %s', async (_caso, cambios) => {
    expect((await enviar({ ...DATOS, ...cambios })).status).toBe(400);
    expect(await prisma.noticia.count()).toBe(0);
  });
});

describe('slug y orden', () => {
  it('genera un slug único que no cambia al editar el título', async () => {
    const primera = await crear();
    const segunda = await crear();
    expect(primera.slug).toBe('como-banar-a-tu-gato');
    expect(segunda.slug).toBe('como-banar-a-tu-gato-2');
    const editada = await editar(primera.id, { titulo: 'Otro título distinto' });
    expect(editada.body.slug).toBe(primera.slug);
  });

  it('ordena por fecha y usa el orden manual solo para desempatar', async () => {
    const antigua = await crear({ titulo: 'Antigua noticia', fechaPublicacion: '2026-01-10' });
    const uno = await crear({ titulo: 'Primera del día' });
    const dos = await crear({ titulo: 'Segunda del día' });
    const slugs = async () => (await publicas()).datos.map((n: { slug: string }) => n.slug);
    expect(await slugs()).toEqual([dos.slug, uno.slug, antigua.slug]);

    const respuesta = await request(app)
      .put('/api/noticias/orden')
      .set('Cookie', cookie)
      .send({ ids: [antigua.id, uno.id, dos.id] });
    expect(respuesta.status).toBe(200);
    expect(await slugs()).toEqual([uno.slug, dos.slug, antigua.slug]);
  });

  it('pagina el listado público y no expone campos internos', async () => {
    for (let i = 0; i < 3; i += 1) await crear();
    const pagina = await publicas('?pagina=2&porPagina=2');
    expect(pagina).toMatchObject({ total: 3, pagina: 2, porPagina: 2 });
    expect(pagina.datos).toHaveLength(1);
    expect(Object.keys(pagina.datos[0]).sort()).toEqual(['fechaPublicacion', 'imagenUrl', 'resumen', 'slug', 'titulo', 'youtubeId']);
    expect((await request(app).get('/api/publico/noticias?porPagina=500')).status).toBe(400);
  });
});

describe('publicación', () => {
  it('las programadas dan 404 y no salen hasta su día en Colombia', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // 14 de diciembre, 23:30 en Bogotá (UTC-5): en UTC ya es 15.
    vi.setSystemTime(new Date('2026-12-15T04:30:00Z'));
    const sesion = await crearSesionConPermisos(app, ['configuracion.gestionar'], 'reloj@prueba.test');
    const creada = await request(app)
      .post('/api/noticias')
      .set('Cookie', sesion)
      .send({ ...DATOS, fechaPublicacion: '2026-12-15' });
    expect(creada.body.programada).toBe(true);
    const { slug } = creada.body as Noticia;

    expect((await detalle(slug)).status).toBe(404);
    expect((await publicas()).total).toBe(0);
    expect(await sitemap()).not.toContain('/noticias');

    vi.setSystemTime(new Date('2026-12-15T05:00:00Z'));
    expect((await detalle(slug)).status).toBe(200);
    expect((await publicas()).total).toBe(1);
    const mapa = await sitemap();
    expect(mapa).toContain('/noticias</loc>');
    expect(mapa).toContain(`/noticias/${slug}</loc>`);
  });

  it('ocultas e inactivas dan 404 y salen del sitemap', async () => {
    const { id, slug } = await crear();
    for (const cambios of [{ visiblePublico: false }, { visiblePublico: true, activo: false }]) {
      await request(app).patch(`/api/noticias/${id}/estado`).set('Cookie', cookie).send(cambios);
      expect((await detalle(slug)).status).toBe(404);
      expect(await sitemap()).not.toContain(slug);
    }
  });

  it(`limita a ${NOTICIAS_POR_VENTANA} consultas por ventana entre listado y detalle`, async () => {
    const { slug } = await crear();
    for (let i = 0; i < NOTICIAS_POR_VENTANA; i += 1) {
      expect((await (i % 2 ? detalle(slug) : request(app).get('/api/publico/noticias'))).status).toBe(200);
    }
    expect((await detalle(slug)).status).toBe(429);
  });
});

describe('recomendación', () => {
  it('muestra el ítem con su precio promocional y lo omite si deja de ser público', async () => {
    const servicio = await crearServicio();
    await prisma.promocion.create({
      data: {
        nombre: 'Descuento de baño',
        tipoDescuento: 'PORCENTAJE',
        valor: 10,
        aplicaA: 'SERVICIO',
        referenciaId: servicio.id,
      },
    });
    const { slug } = await crear({ recomendacion: { tipo: 'SERVICIO', id: servicio.id } });
    expect((await detalle(slug)).body.recomendacion).toMatchObject({
      tipo: 'SERVICIO',
      id: servicio.id,
      nombre: 'Baño',
      precio: 30000,
      promocion: { nombre: 'Descuento de baño', precioPromocional: 27000 },
    });

    for (const cambios of [{ visiblePublico: false }, { visiblePublico: true, activo: false }]) {
      await prisma.servicio.update({ where: { id: servicio.id }, data: cambios });
      const respuesta = await detalle(slug);
      expect(respuesta.status).toBe(200);
      expect(respuesta.body.recomendacion).toBeNull();
    }
  });

  it('omite paquetes con un servicio inactivo y productos vencidos o de categoría inactiva', async () => {
    const servicio = await crearServicio();
    const paquete = await prisma.paquete.create({
      data: { nombre: 'Spa', precio: 50000, servicios: { create: { servicioId: servicio.id } } },
    });
    const categoria = await prisma.categoriaProducto.create({ data: { nombre: 'Aseo' } });
    const producto = await prisma.producto.create({
      data: { nombre: 'Champú', precioVenta: 20000, categoriaId: categoria.id },
    });
    const conPaquete = await crear({ recomendacion: { tipo: 'PAQUETE', id: paquete.id } });
    const conProducto = await crear({ recomendacion: { tipo: 'PRODUCTO', id: producto.id } });
    expect((await detalle(conPaquete.slug)).body.recomendacion.nombre).toBe('Spa');
    expect((await detalle(conProducto.slug)).body.recomendacion).toMatchObject({ nombre: 'Champú', precio: 20000 });

    await prisma.servicio.update({ where: { id: servicio.id }, data: { activo: false } });
    await prisma.producto.update({ where: { id: producto.id }, data: { fechaVencimiento: new Date('2020-01-01') } });
    expect((await detalle(conPaquete.slug)).body.recomendacion).toBeNull();
    expect((await detalle(conProducto.slug)).body.recomendacion).toBeNull();

    await prisma.producto.update({ where: { id: producto.id }, data: { fechaVencimiento: null } });
    await prisma.categoriaProducto.update({ where: { id: categoria.id }, data: { activo: false } });
    expect((await detalle(conProducto.slug)).body.recomendacion).toBeNull();
  });

  it('conserva al editar un ítem ya desactivado, permite quitarlo y se anula si se borra', async () => {
    const servicio = await crearServicio();
    const noticia = await crear({ recomendacion: { tipo: 'SERVICIO', id: servicio.id } });
    await prisma.servicio.update({ where: { id: servicio.id }, data: { activo: false } });
    const misma = { recomendacion: { tipo: 'SERVICIO', id: servicio.id } };
    expect((await editar(noticia.id, misma)).status).toBe(200);
    expect((await enviar({ ...DATOS, ...misma })).status).toBe(400);
    expect((await editar(noticia.id, { recomendacion: null })).body.recomendacion).toBeNull();

    await prisma.servicio.update({ where: { id: servicio.id }, data: { activo: true } });
    await editar(noticia.id, misma);
    await prisma.servicio.delete({ where: { id: servicio.id } });
    expect((await prisma.noticia.findUniqueOrThrow({ where: { id: noticia.id } })).servicioId).toBeNull();
  });
});

describe('portada', () => {
  it('sube, reemplaza y quita dejando solo el archivo vigente', async () => {
    const { id } = await crear();
    expect((await subir(id)).status).toBe(201);
    expect((await subir(id)).status).toBe(200);
    expect(await archivos()).toHaveLength(1);
    const quitada = await request(app).delete(`/api/noticias/${id}/imagen`).set('Cookie', cookie);
    expect(quitada.body.imagenUrl).toBeNull();
    expect(await archivos()).toEqual([]);
  });

  it('valida firma binaria y tamaño sin dejar archivos', async () => {
    const { id } = await crear();
    expect((await subir(id, Buffer.from('no soy una imagen'))).status).toBe(415);
    expect((await subir(id, Buffer.concat([PNG, Buffer.alloc(TAMANO_MAXIMO_IMAGEN_GALERIA)]))).status).toBe(413);
    expect(await archivos()).toEqual([]);
  });

  it('al eliminar la noticia borra su archivo', async () => {
    const { id } = await crear();
    await subir(id);
    expect((await request(app).delete(`/api/noticias/${id}`).set('Cookie', cookie)).status).toBe(204);
    expect(await archivos()).toEqual([]);
    expect(await prisma.noticia.count()).toBe(0);
  });
});

describe('video y fotos adicionales', () => {
  const foto = (id: number, contenido: Buffer = PNG) =>
    request(app)
      .post(`/api/noticias/${id}/imagenes`)
      .set('Cookie', cookie)
      .attach('foto_noticia', contenido, { filename: 'foto.png', contentType: 'image/png' });
  const idsDe = (cuerpo: { imagenes: Array<{ id: number }> }) => cuerpo.imagenes.map((imagen) => imagen.id);

  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'YOUTUBE', false],
    ['https://youtube.com/shorts/dQw4w9WgXcQ', 'YOUTUBE', true],
    ['https://www.instagram.com/reel/Abc123/', 'INSTAGRAM', true],
    ['https://www.tiktok.com/@amor/video/123456', 'TIKTOK', true],
  ])('publica los datos del video %s', async (videoUrl, plataforma, vertical) => {
    const { slug } = await crear({ videoUrl });
    expect((await detalle(slug)).body.video).toMatchObject({ videoUrl, plataforma, vertical });
  });

  it('rechaza enlaces no admitidos y permite quitar el video', async () => {
    for (const videoUrl of ['https://vimeo.com/1', 'http://youtu.be/dQw4w9WgXcQ', 'javascript:alert(1)']) {
      expect((await enviar({ ...DATOS, videoUrl })).status).toBe(400);
    }
    const noticia = await crear({ videoUrl: 'https://youtu.be/dQw4w9WgXcQ' });
    expect((await editar(noticia.id, { videoUrl: '' })).body.videoUrl).toBeNull();
    expect((await detalle(noticia.slug)).body.video).toBeNull();
  });

  it('elige la imagen de la tarjeta: portada, YouTube, primera foto o ninguna', async () => {
    const { id } = await crear({ videoUrl: 'https://youtu.be/dQw4w9WgXcQ' });
    const tarjeta = async () => (await publicas()).datos[0];
    await foto(id);
    expect(await tarjeta()).toMatchObject({ imagenUrl: null, youtubeId: 'dQw4w9WgXcQ' });
    await editar(id, { videoUrl: null });
    expect((await tarjeta()).imagenUrl).toContain(`noticia-${id}-foto`);
    await editar(id, { videoUrl: 'https://youtu.be/dQw4w9WgXcQ' });
    await subir(id);
    expect(await tarjeta()).toMatchObject({ youtubeId: null });
    expect((await tarjeta()).imagenUrl).not.toContain('-foto');
  });

  it('admite 5 fotos, también con subidas simultáneas, y valida el contenido', async () => {
    const { id } = await crear();
    expect((await foto(id, Buffer.from('no soy una imagen'))).status).toBe(415);
    for (let i = 0; i < 4; i += 1) expect((await foto(id)).status).toBe(201);
    const estados = (await Promise.all([foto(id), foto(id)])).map((respuesta) => respuesta.status);
    expect(estados.sort()).toEqual([201, 409]);
    expect(await prisma.imagenNoticia.count()).toBe(5);
    expect(await archivos()).toHaveLength(5);
  });

  it('reordena y elimina fotos, sin tocar las de otra noticia', async () => {
    const { id, slug } = await crear();
    const otra = await crear();
    await foto(id);
    const ids = idsDe((await foto(id)).body);
    const ajena = idsDe((await foto(otra.id)).body)[0]!;
    const ordenar = (lista: number[]) =>
      request(app).put(`/api/noticias/${id}/imagenes/orden`).set('Cookie', cookie).send({ ids: lista });
    const invertidas = [...ids].reverse();
    expect(idsDe((await ordenar(invertidas)).body)).toEqual(invertidas);
    expect((await ordenar([ids[0]!, ajena])).status).toBe(400);
    expect((await detalle(slug)).body.imagenes).toHaveLength(2);

    const borrar = (imagenId: number) =>
      request(app).delete(`/api/noticias/${id}/imagenes/${imagenId}`).set('Cookie', cookie);
    expect((await borrar(ajena)).status).toBe(404);
    expect(idsDe((await borrar(ids[0]!)).body)).toEqual([ids[1]]);
    expect(await archivos()).toHaveLength(2);
  });

  it('al eliminar la noticia borra portada y fotos', async () => {
    const { id } = await crear();
    await subir(id);
    await foto(id);
    await foto(id);
    expect(await archivos()).toHaveLength(3);
    expect((await request(app).delete(`/api/noticias/${id}`).set('Cookie', cookie)).status).toBe(204);
    expect(await archivos()).toEqual([]);
    expect(await prisma.imagenNoticia.count()).toBe(0);
  });

  it('exige el permiso para las fotos', async () => {
    const { id } = await crear();
    const otra = await crearSesionConPermisos(app, ['fidelizacion.gestionar'], 'sin-fotos@prueba.test');
    expect((await request(app).post(`/api/noticias/${id}/imagenes`).set('Cookie', otra)).status).toBe(403);
  });
});
