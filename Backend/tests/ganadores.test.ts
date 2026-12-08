import { existsSync } from 'node:fs';
import { readdir, rm } from 'node:fs/promises';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { CARPETA_IMAGENES_GANADORES, TAMANO_MAXIMO_IMAGEN_GALERIA } from '../src/config/multer.js';
import { prisma } from '../src/config/prisma.js';
import { diaDeNegocio } from '../src/utils/promociones.js';
import { crearSesionConPermisos, limpiarBaseDeDatos } from './helpers/fixtures.js';

// Contenidos sintéticos con la firma binaria real de cada formato.
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('png ganador')]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('jpg ganador')]);

interface Ganador {
  id: number;
  nombreGanador: string;
  fechaEntrega: string;
  campanaId: number | null;
  imagenUrl: string | null;
}

const DATOS = {
  nombreGanador: 'Laura M.',
  nombreMascota: 'Lulú',
  premio: 'Shampoo gratis',
  categoriaPeriodo: 'MENSUAL',
  autorizacionCliente: true,
};

beforeEach(async () => {
  await limpiarBaseDeDatos();
  await rm(CARPETA_IMAGENES_GANADORES, { recursive: true, force: true });
});

afterAll(async () => {
  await rm(CARPETA_IMAGENES_GANADORES, { recursive: true, force: true });
  await prisma.$disconnect();
});

const sesionAdmin = () => crearSesionConPermisos(app, ['configuracion.gestionar'], 'admin-ganadores@prueba.test');

async function crear(cookie: string, cambios: Record<string, unknown> = {}): Promise<Ganador> {
  const respuesta = await request(app).post('/api/ganadores').set('Cookie', cookie).send({ ...DATOS, ...cambios });
  expect(respuesta.status).toBe(201);
  return respuesta.body as Ganador;
}

function subir(cookie: string, id: number, contenido: Buffer, nombre: string, tipo: string) {
  return request(app)
    .post(`/api/ganadores/${id}/imagen`)
    .set('Cookie', cookie)
    .attach('imagen_ganador', contenido, { filename: nombre, contentType: tipo });
}

const archivos = async (): Promise<string[]> =>
  existsSync(CARPETA_IMAGENES_GANADORES) ? readdir(CARPETA_IMAGENES_GANADORES) : [];

const publicos = async () =>
  (await request(app).get('/api/publico/catalogo')).body.ganadores as Array<Record<string, unknown>>;

describe('permisos', () => {
  it('exige sesión y el permiso de configuración', async () => {
    expect((await request(app).get('/api/ganadores')).status).toBe(401);
    const cookie = await crearSesionConPermisos(app, ['fidelizacion.gestionar'], 'sin-permiso@prueba.test');
    expect((await request(app).get('/api/ganadores').set('Cookie', cookie)).status).toBe(403);
    expect((await request(app).post('/api/ganadores').set('Cookie', cookie).send(DATOS)).status).toBe(403);
  });
});

describe('creación y edición', () => {
  it.each([
    ['sin autorización', { autorizacionCliente: undefined }],
    ['con autorización negada', { autorizacionCliente: false }],
    ['con fecha futura', { fechaEntrega: '2999-01-01' }],
    ['con periodo desconocido', { categoriaPeriodo: 'DIARIO' }],
    ['con campaña inexistente', { campanaId: 99999 }],
    ['sin premio', { premio: '' }],
    ['con datos personales no previstos', { documento: '123456' }],
  ])('rechaza una publicación %s', async (_caso, cambios) => {
    const cookie = await sesionAdmin();
    const respuesta = await request(app).post('/api/ganadores').set('Cookie', cookie).send({ ...DATOS, ...cambios });
    expect(respuesta.status).toBe(400);
    expect(await prisma.publicacionGanador.count()).toBe(0);
  });

  it('usa hoy como fecha por defecto y deja la más nueva de primera', async () => {
    const cookie = await sesionAdmin();
    const primera = await crear(cookie, { nombreGanador: 'Ana' });
    const segunda = await crear(cookie, { nombreGanador: 'Beto' });
    expect(primera.fechaEntrega).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect((await publicos()).map((g) => g.id)).toEqual([segunda.id, primera.id]);
  });

  it('desvincula la campaña si esta se borra', async () => {
    const cookie = await sesionAdmin();
    const campana = await prisma.campanaFidelizacion.create({
      data: {
        titulo: 'Reto',
        descripcion: 'Reto',
        tipoMeta: 'CANTIDAD_COMPRAS',
        valorMeta: 4,
        periodicidad: 'MES',
        recompensaDescripcion: 'Premio',
      },
    });
    const creado = await crear(cookie, { campanaId: campana.id });
    await prisma.campanaFidelizacion.delete({ where: { id: campana.id } });
    const respuesta = await request(app).get(`/api/ganadores/${creado.id}`).set('Cookie', cookie);
    expect(respuesta.body.campanaId).toBeNull();
  });

  it('reordena y exige la lista completa', async () => {
    const cookie = await sesionAdmin();
    const a = await crear(cookie);
    const b = await crear(cookie);
    const incompleta = await request(app).put('/api/ganadores/orden').set('Cookie', cookie).send({ ids: [a.id] });
    expect(incompleta.status).toBe(400);
    const completa = await request(app).put('/api/ganadores/orden').set('Cookie', cookie).send({ ids: [a.id, b.id] });
    expect(completa.status).toBe(200);
    expect((await publicos()).map((g) => g.id)).toEqual([a.id, b.id]);
  });
});

describe('foto', () => {
  it('sube, reemplaza y borra el archivo físico', async () => {
    const cookie = await sesionAdmin();
    const { id } = await crear(cookie);
    const alta = await subir(cookie, id, PNG, 'foto.png', 'image/png');
    expect(alta.status).toBe(201);
    expect(alta.body.imagenUrl).toMatch(/^\/uploads\/ganadores\/ganador-/);
    const [original] = await archivos();

    expect((await subir(cookie, id, JPG, 'foto.jpg', 'image/jpeg')).status).toBe(200);
    const trasReemplazo = await archivos();
    expect(trasReemplazo).toHaveLength(1);
    expect(trasReemplazo[0]).not.toBe(original);

    expect((await request(app).delete(`/api/ganadores/${id}/imagen`).set('Cookie', cookie)).status).toBe(200);
    expect(await archivos()).toHaveLength(0);

    await subir(cookie, id, PNG, 'foto.png', 'image/png');
    expect((await request(app).delete(`/api/ganadores/${id}`).set('Cookie', cookie)).status).toBe(204);
    expect(await archivos()).toHaveLength(0);
  });

  it('rechaza contenido que no corresponde y archivos de más de 5 MB', async () => {
    const cookie = await sesionAdmin();
    const { id } = await crear(cookie);
    expect((await subir(cookie, id, Buffer.from('%PDF-1.4'), 'foto.png', 'image/png')).status).toBe(415);
    const grande = Buffer.concat([PNG, Buffer.alloc(TAMANO_MAXIMO_IMAGEN_GALERIA)]);
    expect((await subir(cookie, id, grande, 'foto.png', 'image/png')).status).toBe(413);
    expect(await archivos()).toHaveLength(0);
  });
});

describe('fecha límite de publicación', () => {
  const hoy = () => diaDeNegocio();
  const dias = (cuantos: number) => diaDeNegocio(new Date(Date.now() + cuantos * 24 * 60 * 60 * 1000));
  const detalle = async (cookie: string, id: number) =>
    (await request(app).get(`/api/ganadores/${id}`).set('Cookie', cookie)).body as Record<string, unknown>;

  it('muestra sin límite y hasta el día elegido inclusive; la vencida queda solo en el panel', async () => {
    const cookie = await sesionAdmin();
    const sinLimite = await crear(cookie);
    const venceHoy = await crear(cookie, { visibleHasta: hoy() });
    const futura = await crear(cookie, { visibleHasta: dias(5) });
    const vencida = await crear(cookie, { fechaEntrega: dias(-10), visibleHasta: dias(-1) });

    expect((await publicos()).map((g) => g.id).sort()).toEqual([sinLimite.id, venceHoy.id, futura.id].sort());
    expect(await detalle(cookie, vencida.id)).toMatchObject({ expirado: true, visibleHasta: dias(-1) });
    expect(await detalle(cookie, venceHoy.id)).toMatchObject({ expirado: false, visibleHasta: hoy() });
    const panel = await request(app).get('/api/ganadores').set('Cookie', cookie);
    expect(panel.body).toHaveLength(4);
  });

  it('permite editar una vencida y volver a publicarla al limpiar la fecha', async () => {
    const cookie = await sesionAdmin();
    const { id } = await crear(cookie, { fechaEntrega: dias(-10), visibleHasta: dias(-1) });
    const editar = (cambios: Record<string, unknown>) => {
      const { autorizacionCliente: _autorizacion, ...datos } = DATOS;
      return request(app).put(`/api/ganadores/${id}`).set('Cookie', cookie).send({ ...datos, ...cambios });
    };

    expect((await editar({ premio: 'Otro premio' })).body).toMatchObject({ expirado: true, visibleHasta: dias(-1) });
    expect((await editar({ visibleHasta: null })).body).toMatchObject({ expirado: false, visibleHasta: null });
    expect((await publicos()).map((g) => g.id)).toEqual([id]);
  });

  it('rechaza un límite anterior a la entrega, al crear y al editar', async () => {
    const cookie = await sesionAdmin();
    const alCrear = await request(app)
      .post('/api/ganadores')
      .set('Cookie', cookie)
      .send({ ...DATOS, visibleHasta: dias(-1) });
    expect(alCrear.status).toBe(400);

    const { id } = await crear(cookie, { fechaEntrega: dias(-10), visibleHasta: dias(-5) });
    const { autorizacionCliente: _autorizacion, ...datos } = DATOS;
    // Mover la entrega después del límite guardado también es incoherente.
    const alEditar = await request(app)
      .put(`/api/ganadores/${id}`)
      .set('Cookie', cookie)
      .send({ ...datos, fechaEntrega: hoy() });
    expect(alEditar.status).toBe(400);
  });
});

describe('muro público', () => {
  it('solo muestra activas y visibles, sin campos internos', async () => {
    const cookie = await sesionAdmin();
    const visible = await crear(cookie);
    await crear(cookie, { visiblePublico: false });
    const inactiva = await crear(cookie);
    await request(app).patch(`/api/ganadores/${inactiva.id}/estado`).set('Cookie', cookie).send({ activo: false });

    const lista = await publicos();
    expect(lista.map((g) => g.id)).toEqual([visible.id]);
    expect(Object.keys(lista[0] ?? {}).sort()).toEqual(
      [
        'categoriaPeriodo',
        'etiquetaPeriodo',
        'fechaEntrega',
        'id',
        'imagenUrl',
        'mensaje',
        'nombreGanador',
        'nombreMascota',
        'premio',
      ].sort(),
    );
  });

  it('limita a 12 publicaciones', async () => {
    await prisma.publicacionGanador.createMany({
      data: Array.from({ length: 14 }, (_, orden) => ({
        nombreGanador: `Ganador ${orden}`,
        premio: 'Premio',
        categoriaPeriodo: 'RETO' as const,
        fechaEntrega: new Date('2026-01-01'),
        autorizacionCliente: true,
        orden,
      })),
    });
    expect(await publicos()).toHaveLength(12);
  });
});
