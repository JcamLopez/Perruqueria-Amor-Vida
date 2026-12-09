import { existsSync } from 'node:fs';
import { readdir, rm } from 'node:fs/promises';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { CARPETA_IMAGENES_ADOPCION, TAMANO_MAXIMO_IMAGEN_GALERIA } from '../src/config/multer.js';
import { prisma } from '../src/config/prisma.js';
import { ADOPCION_POR_VENTANA, almacenAdopcionPublica } from '../src/middlewares/rate-limit.middleware.js';
import { crearSesionConPermisos, limpiarBaseDeDatos } from './helpers/fixtures.js';

// Contenidos sintéticos con la firma binaria real.
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('png adopcion')]);

const DATOS = {
  nombre: 'Canela',
  especie: 'PERRO',
  tamano: 'MEDIANO',
  sexo: 'HEMBRA',
  edadAproximada: '2 años aprox.',
  raza: null,
  vacunado: true,
  esterilizado: false,
  descripcion: 'Tranquila, cariñosa y buena con otros perros.',
};

interface Animal {
  id: number;
  nombre: string;
  estado: string;
  fotos: Array<{ id: number; url: string }>;
}

let cookie: string;

beforeEach(async () => {
  await limpiarBaseDeDatos();
  await almacenAdopcionPublica.resetAll();
  await rm(CARPETA_IMAGENES_ADOPCION, { recursive: true, force: true });
  cookie = await crearSesionConPermisos(app, ['configuracion.gestionar'], 'admin-adopcion@prueba.test');
});

afterAll(async () => {
  await rm(CARPETA_IMAGENES_ADOPCION, { recursive: true, force: true });
  await prisma.$disconnect();
});

async function crear(cambios: Record<string, unknown> = {}): Promise<Animal> {
  const respuesta = await request(app).post('/api/adopcion').set('Cookie', cookie).send({ ...DATOS, ...cambios });
  expect(respuesta.status).toBe(201);
  return respuesta.body as Animal;
}

const subir = (id: number, contenido: Buffer = PNG, nombre = 'foto.png', tipo = 'image/png') =>
  request(app)
    .post(`/api/adopcion/${id}/fotos`)
    .set('Cookie', cookie)
    .attach('foto_adopcion', contenido, { filename: nombre, contentType: tipo });

const estado = (id: number, cambios: Record<string, unknown>) =>
  request(app).patch(`/api/adopcion/${id}/estado`).set('Cookie', cookie).send(cambios);

const archivos = async (): Promise<string[]> =>
  existsSync(CARPETA_IMAGENES_ADOPCION) ? readdir(CARPETA_IMAGENES_ADOPCION) : [];

const publicos = async () =>
  (await request(app).get('/api/publico/adopcion')).body as Array<Record<string, unknown>>;

describe('permisos', () => {
  it('exige sesión y el permiso de configuración', async () => {
    expect((await request(app).get('/api/adopcion')).status).toBe(401);
    const otra = await crearSesionConPermisos(app, ['fidelizacion.gestionar'], 'sin-permiso@prueba.test');
    expect((await request(app).get('/api/adopcion').set('Cookie', otra)).status).toBe(403);
    expect((await request(app).post('/api/adopcion').set('Cookie', otra).send(DATOS)).status).toBe(403);
    expect(await prisma.animalAdopcion.count()).toBe(0);
  });
});

describe('datos del animal', () => {
  it.each([
    ['sin nombre', { nombre: '' }],
    ['con especie desconocida', { especie: 'AVE' }],
    ['con sexo desconocido', { sexo: 'X' }],
    ['sin edad', { edadAproximada: '' }],
    ['con descripción muy corta', { descripcion: 'Lindo' }],
    ['con estado en la creación', { estado: 'ADOPTADO' }],
  ])('rechaza un animal %s', async (_caso, cambios) => {
    const respuesta = await request(app).post('/api/adopcion').set('Cookie', cookie).send({ ...DATOS, ...cambios });
    expect(respuesta.status).toBe(400);
    expect(await prisma.animalAdopcion.count()).toBe(0);
  });

  it('crea disponible, deja el nuevo de primero, edita y reordena', async () => {
    const primero = await crear({ nombre: 'Max' });
    const segundo = await crear({ nombre: 'Luna' });
    expect(primero.estado).toBe('DISPONIBLE');
    expect((await publicos()).map((animal) => animal.nombre)).toEqual(['Luna', 'Max']);

    const editado = await request(app)
      .put(`/api/adopcion/${primero.id}`)
      .set('Cookie', cookie)
      .send({ ...DATOS, nombre: 'Max', raza: 'Criollo' });
    expect(editado.body.raza).toBe('Criollo');

    const orden = (ids: number[]) => request(app).put('/api/adopcion/orden').set('Cookie', cookie).send({ ids });
    expect((await orden([primero.id])).status).toBe(400);
    expect((await orden([primero.id, segundo.id])).status).toBe(200);
    expect((await publicos()).map((animal) => animal.nombre)).toEqual(['Max', 'Luna']);
  });
});

describe('vitrina pública', () => {
  it('solo muestra disponibles, visibles y activos, sin campos internos', async () => {
    const animal = await crear();
    await subir(animal.id);
    const [publico] = await publicos();
    expect(Object.keys(publico ?? {}).sort()).toEqual([
      'descripcion',
      'edadAproximada',
      'especie',
      'esterilizado',
      'id',
      'imagenes',
      'nombre',
      'raza',
      'sexo',
      'tamano',
      'vacunado',
    ]);
    expect((publico?.imagenes as string[])[0]).toMatch(/^\/uploads\/adopcion\/adopcion-/);

    for (const [oculto, visible] of [
      [{ estado: 'ADOPTADO' }, { estado: 'DISPONIBLE' }],
      [{ visiblePublico: false }, { visiblePublico: true }],
      [{ activo: false }, { activo: true }],
    ]) {
      await estado(animal.id, oculto!);
      expect(await publicos()).toEqual([]);
      await estado(animal.id, visible!);
      expect(await publicos()).toHaveLength(1);
    }
    expect((await estado(animal.id, {})).status).toBe(400);
  });
});

describe('ruta pública propia', () => {
  it('no va en el catálogo y el sitemap la incluye solo si hay disponibles', async () => {
    const sitemap = async () => (await request(app).get('/sitemap.xml')).text;
    expect(await sitemap()).not.toContain('/adopcion</loc>');
    const animal = await crear();
    expect((await request(app).get('/api/publico/catalogo')).body).not.toHaveProperty('adopcion');
    expect(await sitemap()).toContain('/adopcion</loc>');
    await estado(animal.id, { estado: 'ADOPTADO' });
    expect(await sitemap()).not.toContain('/adopcion</loc>');
  });

  it(`limita a ${ADOPCION_POR_VENTANA} consultas por ventana`, async () => {
    for (let i = 0; i < ADOPCION_POR_VENTANA; i += 1) {
      expect((await request(app).get('/api/publico/adopcion')).status).toBe(200);
    }
    expect((await request(app).get('/api/publico/adopcion')).status).toBe(429);
  });
});

describe('fotos', () => {
  it('admite máximo 5, permite elegir la portada y quitar una', async () => {
    const { id } = await crear();
    for (let i = 0; i < 5; i += 1) expect((await subir(id)).status).toBe(201);
    expect((await subir(id)).status).toBe(409);
    expect(await archivos()).toHaveLength(5);

    const { fotos } = (await request(app).get(`/api/adopcion/${id}`).set('Cookie', cookie)).body as Animal;
    const ids = fotos.map((foto) => foto.id).reverse();
    const reordenadas = await request(app).put(`/api/adopcion/${id}/fotos/orden`).set('Cookie', cookie).send({ ids });
    expect(reordenadas.body.fotos.map((foto: { id: number }) => foto.id)).toEqual(ids);
    expect((await publicos())[0]?.imagenes).toEqual(reordenadas.body.fotos.map((foto: { url: string }) => foto.url));

    const quitada = await request(app).delete(`/api/adopcion/${id}/fotos/${ids[0]}`).set('Cookie', cookie);
    expect(quitada.body.fotos).toHaveLength(4);
    expect(await archivos()).toHaveLength(4);
  });

  it('no supera el máximo con subidas simultáneas ni deja archivos huérfanos', async () => {
    const { id } = await crear();
    for (let i = 0; i < 4; i += 1) expect((await subir(id)).status).toBe(201);
    const estados = (await Promise.all([subir(id), subir(id), subir(id)])).map((respuesta) => respuesta.status);
    expect(estados.sort()).toEqual([201, 409, 409]);
    expect(await prisma.fotoAdopcion.count()).toBe(5);
    expect(await archivos()).toHaveLength(5);
  });

  it('no permite tocar fotos de otro animal', async () => {
    const uno = await crear();
    const otro = await crear({ nombre: 'Max' });
    const fotoId = (await subir(uno.id)).body.fotos[0].id as number;
    expect((await request(app).delete(`/api/adopcion/${otro.id}/fotos/${fotoId}`).set('Cookie', cookie)).status).toBe(404);
    expect(await archivos()).toHaveLength(1);
  });

  it('valida firma binaria, tipo y tamaño sin dejar archivos', async () => {
    const { id } = await crear();
    expect((await subir(id, Buffer.from('no soy una imagen'))).status).toBe(415);
    expect((await subir(id, PNG, 'foto.gif', 'image/gif')).status).toBe(415);
    const grande = Buffer.concat([PNG, Buffer.alloc(TAMANO_MAXIMO_IMAGEN_GALERIA)]);
    expect((await subir(id, grande)).status).toBe(413);
    expect(await archivos()).toEqual([]);
    expect(await prisma.fotoAdopcion.count()).toBe(0);
  });

  it('al eliminar el animal borra todos sus archivos y no los de otros', async () => {
    const uno = await crear();
    const otro = await crear({ nombre: 'Max' });
    for (let i = 0; i < 5; i += 1) await subir(uno.id);
    await subir(otro.id);

    expect((await request(app).delete(`/api/adopcion/${uno.id}`).set('Cookie', cookie)).status).toBe(204);
    const restantes = await archivos();
    expect(restantes).toHaveLength(1);
    expect(restantes[0]).toContain(`adopcion-${otro.id}-`);
    expect(await prisma.fotoAdopcion.count()).toBe(1);
  });
});
