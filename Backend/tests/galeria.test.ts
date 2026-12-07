import { existsSync } from 'node:fs';
import { readdir, rm } from 'node:fs/promises';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { CARPETA_IMAGENES_GALERIA, TAMANO_MAXIMO_IMAGEN_GALERIA } from '../src/config/multer.js';
import { prisma } from '../src/config/prisma.js';
import { analizarEnlaceVideo, esEnlaceDeRed } from '../src/utils/enlaces.js';
import { crearSesionConPermisos, limpiarBaseDeDatos } from './helpers/fixtures.js';

// Contenidos sintéticos con la firma binaria real de cada formato.
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('png galeria')]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('jpg galeria')]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0x24, 0, 0, 0]), Buffer.from('WEBPVP8 galeria')]);
const PDF = Buffer.from('%PDF-1.4 documento');

const YOUTUBE = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

interface Publicacion {
  id: number;
  tipo: 'ANTES_DESPUES' | 'VIDEO';
  titulo: string;
  orden: number;
  activo: boolean;
  visiblePublico: boolean;
  completa: boolean;
  imagenAntesUrl: string | null;
  imagenDespuesUrl: string | null;
  miniaturaUrl: string | null;
  plataforma: string | null;
  youtubeId: string | null;
  vertical: boolean;
}

beforeEach(async () => {
  await limpiarBaseDeDatos();
  await rm(CARPETA_IMAGENES_GALERIA, { recursive: true, force: true });
});

afterAll(async () => {
  await rm(CARPETA_IMAGENES_GALERIA, { recursive: true, force: true });
  await prisma.$disconnect();
});

const sesionAdmin = () => crearSesionConPermisos(app, ['configuracion.gestionar'], 'admin-galeria@prueba.test');

async function crear(cookie: string, datos: Record<string, unknown>): Promise<Publicacion> {
  const respuesta = await request(app).post('/api/galeria').set('Cookie', cookie).send(datos);
  expect(respuesta.status).toBe(201);
  return respuesta.body as Publicacion;
}

function subir(cookie: string, id: number, campo: string, contenido: Buffer, nombre: string, tipo: string) {
  return request(app)
    .post(`/api/galeria/${id}/imagen/${campo}`)
    .set('Cookie', cookie)
    .attach('imagen_galeria', contenido, { filename: nombre, contentType: tipo });
}

async function archivosGuardados(): Promise<string[]> {
  return existsSync(CARPETA_IMAGENES_GALERIA) ? readdir(CARPETA_IMAGENES_GALERIA) : [];
}

const galeriaPublica = async () =>
  (await request(app).get('/api/publico/catalogo')).body.galeria as Array<Record<string, unknown>>;

describe('enlaces externos', () => {
  it.each([
    [YOUTUBE, { plataforma: 'YOUTUBE', youtubeId: 'dQw4w9WgXcQ', vertical: false }],
    ['https://youtu.be/dQw4w9WgXcQ?t=10', { plataforma: 'YOUTUBE', youtubeId: 'dQw4w9WgXcQ', vertical: false }],
    ['https://youtube.com/shorts/dQw4w9WgXcQ', { plataforma: 'YOUTUBE', youtubeId: 'dQw4w9WgXcQ', vertical: true }],
    ['https://m.youtube.com/watch?v=dQw4w9WgXcQ', { plataforma: 'YOUTUBE', youtubeId: 'dQw4w9WgXcQ', vertical: false }],
    ['https://www.instagram.com/reel/C1a2B3c4D5e/', { plataforma: 'INSTAGRAM', youtubeId: null, vertical: true }],
    ['https://www.instagram.com/reels/C1a2B3c4D5e', { plataforma: 'INSTAGRAM', youtubeId: null, vertical: true }],
    ['https://www.tiktok.com/@amoryvida/video/7234567890123456789', { plataforma: 'TIKTOK', youtubeId: null, vertical: true }],
    ['https://vm.tiktok.com/ZMabc123/', { plataforma: 'TIKTOK', youtubeId: null, vertical: true }],
  ])('acepta %s', (enlace, esperado) => {
    expect(analizarEnlaceVideo(enlace)).toEqual(esperado);
  });

  it.each([
    'http://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v=corto',
    'https://www.youtube.com/channel/abc',
    'https://youtube.com.malicioso.co/watch?v=dQw4w9WgXcQ',
    'https://www.instagram.com/p/C1a2B3c4D5e/',
    'https://www.tiktok.com/@amoryvida',
    'https://vimeo.com/123456',
    'javascript:alert(1)',
    'https://usuario:clave@www.youtube.com/watch?v=dQw4w9WgXcQ',
    'no es un enlace',
  ])('rechaza %s', (enlace) => {
    expect(analizarEnlaceVideo(enlace)).toBeNull();
  });

  it('valida el dominio de cada red social', () => {
    expect(esEnlaceDeRed('https://www.instagram.com/amoryvida', 'instagram')).toBe(true);
    expect(esEnlaceDeRed('https://fb.com/amoryvida', 'facebook')).toBe(true);
    expect(esEnlaceDeRed('https://www.tiktok.com/@amoryvida', 'tiktok')).toBe(true);
    expect(esEnlaceDeRed('https://notiktok.com/@x', 'tiktok')).toBe(false);
    expect(esEnlaceDeRed('http://instagram.com/x', 'instagram')).toBe(false);
  });
});

describe('permisos de la galería', () => {
  it('exige sesión', async () => {
    expect((await request(app).get('/api/galeria')).status).toBe(401);
    expect((await request(app).post('/api/galeria').send({ tipo: 'VIDEO', titulo: 'x', videoUrl: YOUTUBE })).status).toBe(
      401,
    );
  });

  it('exige configuracion.gestionar (Recepcionista recibe 403, también al subir archivos)', async () => {
    const admin = await sesionAdmin();
    const publicacion = await crear(admin, { tipo: 'ANTES_DESPUES', titulo: 'Corte de verano' });
    const recepcion = await crearSesionConPermisos(app, ['ventas.registrar', 'catalogo.ver'], 'recepcion@prueba.test');
    expect((await request(app).get('/api/galeria').set('Cookie', recepcion)).status).toBe(403);
    expect(
      (await request(app).post('/api/galeria').set('Cookie', recepcion).send({ tipo: 'ANTES_DESPUES', titulo: 'Nuevo' }))
        .status,
    ).toBe(403);
    expect((await request(app).delete(`/api/galeria/${publicacion.id}`).set('Cookie', recepcion)).status).toBe(403);
    expect((await subir(recepcion, publicacion.id, 'antes', PNG, 'a.png', 'image/png')).status).toBe(403);
    expect(await archivosGuardados()).toHaveLength(0);
  });
});

describe('CRUD de la galería', () => {
  it('crea, lista en orden, edita, cambia estado y elimina', async () => {
    const admin = await sesionAdmin();
    const transformacion = await crear(admin, {
      tipo: 'ANTES_DESPUES',
      titulo: '  Lulú después del spa  ',
      descripcion: '',
    });
    expect(transformacion).toMatchObject({
      tipo: 'ANTES_DESPUES',
      titulo: 'Lulú después del spa',
      orden: 1,
      activo: true,
      visiblePublico: true,
      completa: false,
    });
    const video = await crear(admin, { tipo: 'VIDEO', titulo: 'Baño de Max', videoUrl: YOUTUBE, visiblePublico: false });
    expect(video).toMatchObject({ orden: 2, plataforma: 'YOUTUBE', youtubeId: 'dQw4w9WgXcQ', completa: true });

    const lista = await request(app).get('/api/galeria').set('Cookie', admin);
    expect((lista.body as Publicacion[]).map((p) => p.id)).toEqual([transformacion.id, video.id]);

    const editada = await request(app)
      .put(`/api/galeria/${video.id}`)
      .set('Cookie', admin)
      .send({ titulo: 'Baño de Max (Short)', videoUrl: 'https://youtube.com/shorts/dQw4w9WgXcQ' });
    expect(editada.status).toBe(200);
    expect(editada.body).toMatchObject({ titulo: 'Baño de Max (Short)', vertical: true });

    const estado = await request(app)
      .patch(`/api/galeria/${video.id}/estado`)
      .set('Cookie', admin)
      .send({ visiblePublico: true, activo: false });
    expect(estado.body).toMatchObject({ visiblePublico: true, activo: false });

    expect((await request(app).delete(`/api/galeria/${video.id}`).set('Cookie', admin)).status).toBe(204);
    expect((await request(app).get(`/api/galeria/${video.id}`).set('Cookie', admin)).status).toBe(404);
  });

  it('el tipo es inmutable y las transformaciones no llevan enlace de video', async () => {
    const admin = await sesionAdmin();
    const publicacion = await crear(admin, { tipo: 'ANTES_DESPUES', titulo: 'Corte de verano' });
    const conTipo = await request(app)
      .put(`/api/galeria/${publicacion.id}`)
      .set('Cookie', admin)
      .send({ titulo: 'Corte de verano', tipo: 'VIDEO' });
    expect(conTipo.status).toBe(400);
    const conVideo = await request(app)
      .put(`/api/galeria/${publicacion.id}`)
      .set('Cookie', admin)
      .send({ titulo: 'Corte de verano', videoUrl: YOUTUBE });
    expect(conVideo.status).toBe(400);
    expect((await prisma.publicacionGaleria.findUniqueOrThrow({ where: { id: publicacion.id } })).tipo).toBe(
      'ANTES_DESPUES',
    );
  });

  it.each([
    ['titulo', { tipo: 'ANTES_DESPUES', titulo: 'ab' }],
    ['tipo', { tipo: 'FOTO', titulo: 'Corte de verano' }],
    ['videoUrl', { tipo: 'VIDEO', titulo: 'Video' }],
    ['videoUrl', { tipo: 'VIDEO', titulo: 'Video', videoUrl: 'https://vimeo.com/123' }],
    ['videoUrl', { tipo: 'VIDEO', titulo: 'Video', videoUrl: 'http://youtu.be/dQw4w9WgXcQ' }],
    ['videoUrl', { tipo: 'ANTES_DESPUES', titulo: 'Corte', videoUrl: YOUTUBE }],
  ])('rechaza datos inválidos al crear (%s)', async (_campo, datos) => {
    const admin = await sesionAdmin();
    const respuesta = await request(app).post('/api/galeria').set('Cookie', admin).send(datos);
    expect(respuesta.status).toBe(400);
    expect(await prisma.publicacionGaleria.count()).toBe(0);
  });

  it('reordena toda la galería en una transacción y exige la lista completa', async () => {
    const admin = await sesionAdmin();
    const a = await crear(admin, { tipo: 'ANTES_DESPUES', titulo: 'Primera' });
    const b = await crear(admin, { tipo: 'VIDEO', titulo: 'Segunda', videoUrl: YOUTUBE });
    const c = await crear(admin, { tipo: 'ANTES_DESPUES', titulo: 'Tercera' });

    const respuesta = await request(app).put('/api/galeria/orden').set('Cookie', admin).send({ ids: [c.id, a.id, b.id] });
    expect(respuesta.status).toBe(200);
    expect((respuesta.body as Publicacion[]).map((p) => [p.id, p.orden])).toEqual([
      [c.id, 1],
      [a.id, 2],
      [b.id, 3],
    ]);

    expect((await request(app).put('/api/galeria/orden').set('Cookie', admin).send({ ids: [a.id, b.id] })).status).toBe(
      400,
    );
    expect(
      (await request(app).put('/api/galeria/orden').set('Cookie', admin).send({ ids: [a.id, a.id, b.id] })).status,
    ).toBe(400);
  });
});

describe('imágenes de la galería', () => {
  it('sube, reemplaza (borra la anterior) y elimina imágenes con nombre generado', async () => {
    const admin = await sesionAdmin();
    const publicacion = await crear(admin, { tipo: 'ANTES_DESPUES', titulo: 'Corte de verano' });

    const antes = await subir(admin, publicacion.id, 'antes', PNG, 'antes.png', 'image/png');
    expect(antes.status).toBe(201);
    expect(antes.body.imagenAntesUrl).toMatch(/^\/uploads\/galeria\/galeria-\d+-antes-[0-9a-f-]{36}\.png$/);
    expect(antes.body.completa).toBe(false);

    const despues = await subir(admin, publicacion.id, 'despues', WEBP, 'despues.webp', 'image/webp');
    expect(despues.status).toBe(201);
    expect(despues.body.completa).toBe(true);

    const reemplazo = await subir(admin, publicacion.id, 'antes', JPG, 'nueva.jpg', 'image/jpeg');
    expect(reemplazo.status).toBe(200);
    expect(reemplazo.body.imagenAntesUrl).toMatch(/\.jpg$/);
    expect(await archivosGuardados()).toHaveLength(2);

    const sinDespues = await request(app).delete(`/api/galeria/${publicacion.id}/imagen/despues`).set('Cookie', admin);
    expect(sinDespues.status).toBe(200);
    expect(sinDespues.body).toMatchObject({ imagenDespuesUrl: null, completa: false });
    expect(await archivosGuardados()).toHaveLength(1);
    expect((await request(app).delete(`/api/galeria/${publicacion.id}/imagen/despues`).set('Cookie', admin)).status).toBe(
      404,
    );

    expect((await request(app).delete(`/api/galeria/${publicacion.id}`).set('Cookie', admin)).status).toBe(204);
    expect(await archivosGuardados()).toHaveLength(0);
  });

  it('rechaza tipos no permitidos, contenido falso y archivos de más de 5 MB', async () => {
    const admin = await sesionAdmin();
    const publicacion = await crear(admin, { tipo: 'ANTES_DESPUES', titulo: 'Corte de verano' });

    const pdf = await subir(admin, publicacion.id, 'antes', PDF, 'foto.pdf', 'application/pdf');
    expect(pdf.status).toBe(415);
    const falso = await subir(admin, publicacion.id, 'antes', PDF, 'foto.png', 'image/png');
    expect(falso.status).toBe(415);
    const grande = Buffer.concat([PNG, Buffer.alloc(TAMANO_MAXIMO_IMAGEN_GALERIA)]);
    expect((await subir(admin, publicacion.id, 'antes', grande, 'grande.png', 'image/png')).status).toBe(413);
    const sinArchivo = await request(app).post(`/api/galeria/${publicacion.id}/imagen/antes`).set('Cookie', admin);
    expect(sinArchivo.status).toBe(400);
    expect(await archivosGuardados()).toHaveLength(0);
  });

  it('cada tipo solo admite sus imágenes', async () => {
    const admin = await sesionAdmin();
    const transformacion = await crear(admin, { tipo: 'ANTES_DESPUES', titulo: 'Corte de verano' });
    const video = await crear(admin, {
      tipo: 'VIDEO',
      titulo: 'Reel',
      videoUrl: 'https://www.instagram.com/reel/C1a2B3c4D5e/',
    });
    expect((await subir(admin, transformacion.id, 'miniatura', PNG, 'm.png', 'image/png')).status).toBe(409);
    expect((await subir(admin, video.id, 'antes', PNG, 'a.png', 'image/png')).status).toBe(409);
    expect((await subir(admin, video.id, 'portada', PNG, 'a.png', 'image/png')).status).toBe(400);
    const miniatura = await subir(admin, video.id, 'miniatura', PNG, 'm.png', 'image/png');
    expect(miniatura.status).toBe(201);
    expect(miniatura.body.miniaturaUrl).toMatch(/^\/uploads\/galeria\//);
  });
});

describe('galería en el catálogo público', () => {
  it('publica solo lo activo, visible y completo, en orden y sin datos internos', async () => {
    const admin = await sesionAdmin();
    const completa = await crear(admin, { tipo: 'ANTES_DESPUES', titulo: 'Completa' });
    await subir(admin, completa.id, 'antes', PNG, 'a.png', 'image/png');
    await subir(admin, completa.id, 'despues', PNG, 'd.png', 'image/png');
    const incompleta = await crear(admin, { tipo: 'ANTES_DESPUES', titulo: 'Incompleta' });
    await subir(admin, incompleta.id, 'antes', PNG, 'a.png', 'image/png');
    await crear(admin, { tipo: 'VIDEO', titulo: 'Oculto', videoUrl: YOUTUBE, visiblePublico: false });
    const inactivo = await crear(admin, { tipo: 'VIDEO', titulo: 'Inactivo', videoUrl: YOUTUBE });
    await request(app).patch(`/api/galeria/${inactivo.id}/estado`).set('Cookie', admin).send({ activo: false });
    const tiktok = await crear(admin, {
      tipo: 'VIDEO',
      titulo: 'TikTok',
      videoUrl: 'https://www.tiktok.com/@amoryvida/video/7234567890123456789',
    });
    await request(app).put('/api/galeria/orden').set('Cookie', admin).send({
      ids: [tiktok.id, completa.id, incompleta.id, inactivo.id, (await prisma.publicacionGaleria.findFirstOrThrow({ where: { titulo: 'Oculto' } })).id],
    });

    const galeria = await galeriaPublica();
    expect(galeria.map((p) => p.titulo)).toEqual(['TikTok', 'Completa']);
    expect(galeria[0]).toMatchObject({ plataforma: 'TIKTOK', vertical: true, youtubeId: null });
    expect(galeria[1]?.imagenAntesUrl).toMatch(/^\/uploads\/galeria\//);
    for (const publicacion of galeria) {
      expect(Object.keys(publicacion).sort()).toEqual(
        [
          'descripcion',
          'id',
          'imagenAntesUrl',
          'imagenDespuesUrl',
          'miniaturaUrl',
          'plataforma',
          'tipo',
          'titulo',
          'vertical',
          'videoUrl',
          'youtubeId',
        ].sort(),
      );
    }
  });

  it('las imágenes publicadas se sirven como archivos públicos', async () => {
    const admin = await sesionAdmin();
    const publicacion = await crear(admin, { tipo: 'ANTES_DESPUES', titulo: 'Completa' });
    const subida = await subir(admin, publicacion.id, 'antes', PNG, 'a.png', 'image/png');
    const archivo = await request(app).get(subida.body.imagenAntesUrl as string);
    expect(archivo.status).toBe(200);
    expect(archivo.headers['content-type']).toMatch(/image\/png/);
  });
});
