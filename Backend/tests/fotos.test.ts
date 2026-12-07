import { existsSync } from 'node:fs';
import { readdir, rm } from 'node:fs/promises';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { CARPETA_FOTOS_MASCOTAS, CARPETA_FOTOS_VISITAS, TAMANO_MAXIMO_FOTO_PRIVADA } from '../src/config/multer.js';
import { prisma } from '../src/config/prisma.js';
import { crearSesionConPermisos, limpiarBaseDeDatos } from './helpers/fixtures.js';

// Contenidos sintéticos con la firma binaria real de cada formato.
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('datos jpg de prueba')]);
const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('datos png de prueba'),
]);
const WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.from([0x10, 0x00, 0x00, 0x00]),
  Buffer.from('WEBP'),
  Buffer.from('VP8 datos'),
]);
const PDF = Buffer.from('%PDF-1.4\ncontenido');

// Permisos que el seed asigna a cada rol de fábrica (en lo relevante para este módulo).
const PERMISOS_ADMIN = [
  'propietarios.gestionar',
  'mascotas.gestionar',
  'ordenes.gestionar',
  'catalogo.ver',
  'roles.gestionar',
  'usuarios.gestionar',
];
const PERMISOS_RECEPCION = [
  'propietarios.gestionar',
  'mascotas.gestionar',
  'ordenes.gestionar',
  'catalogo.ver',
  'productos.ver',
  'ventas.registrar',
];

const NOMBRE_MASCOTA = /^mascota-\d+-[0-9a-f-]{36}\.(jpg|png|webp)$/;
const NOMBRE_VISITA = /^orden-\d+-[0-9a-f-]{36}\.(jpg|png|webp)$/;

async function limpiarCarpetas() {
  await rm(CARPETA_FOTOS_MASCOTAS, { recursive: true, force: true });
  await rm(CARPETA_FOTOS_VISITAS, { recursive: true, force: true });
}

beforeEach(async () => {
  await limpiarBaseDeDatos();
  await limpiarCarpetas();
});

afterAll(async () => {
  await limpiarCarpetas();
  await prisma.$disconnect();
});

const archivosEn = async (carpeta: string) => (existsSync(carpeta) ? readdir(carpeta) : []);

async function crearEscenario(datos: { activo?: boolean } = {}) {
  const propietario = await prisma.propietario.create({
    data: { documento: '900100', nombreCompleto: 'Laura Gómez', telefono: '3001234567', direccion: 'Calle 10 # 4-21' },
  });
  const mascota = await prisma.mascota.create({
    data: { propietarioId: propietario.id, nombre: 'Luna', especie: 'PERRO', activo: datos.activo ?? true },
  });
  return { propietario, mascota };
}

async function crearOrden(mascotaId: number, estado: 'PENDIENTE' | 'FINALIZADO' | 'CANCELADO' = 'FINALIZADO') {
  const usuario = await prisma.usuario.findFirstOrThrow();
  return prisma.ordenServicio.create({
    data: {
      mascotaId,
      usuarioId: usuario.id,
      estado,
      observaciones: 'Se dejó secar con calma, se asusta con el secador.',
      detalles: {
        create: [
          { tipoItem: 'SERVICIO', referenciaId: 1, descripcion: 'Baño', precioAplicado: 30000 },
          {
            tipoItem: 'PAQUETE',
            referenciaId: 2,
            descripcion: 'Spa completo',
            precioAplicado: 70000,
            descuentoAplicado: 10000,
            incluye: JSON.stringify([
              { id: 1, nombre: 'Baño' },
              { id: 3, nombre: 'Corte de uñas' },
            ]),
          },
        ],
      },
    },
  });
}

function subir(cookie: string, ruta: string, contenido: Buffer, nombre: string, tipo: string) {
  return request(app).put(ruta).set('Cookie', cookie).attach('foto', contenido, { filename: nombre, contentType: tipo });
}

// Lee la respuesta como binario sin importar el Content-Type.
function ver(cookie: string | null, ruta: string) {
  const solicitud = request(app).get(ruta);
  if (cookie) solicitud.set('Cookie', cookie);
  return solicitud.buffer(true).parse((respuesta, callback) => {
    const partes: Buffer[] = [];
    respuesta.on('data', (parte: Buffer) => partes.push(parte));
    respuesta.on('end', () => callback(null, Buffer.concat(partes)));
  });
}

describe('Permisos de las fotos privadas', () => {
  it('rechaza sin sesión (401) todas las operaciones sobre fotos', async () => {
    const { mascota } = await crearEscenario();
    await crearSesionConPermisos(app, PERMISOS_ADMIN, 'admin@prueba.test');
    const orden = await crearOrden(mascota.id);
    for (const ruta of [`/api/mascotas/${mascota.id}/foto`, `/api/ordenes/${orden.id}/foto`]) {
      expect((await request(app).get(ruta)).status).toBe(401);
      expect((await request(app).put(ruta).attach('foto', JPG, 'foto.jpg')).status).toBe(401);
      expect((await request(app).delete(ruta)).status).toBe(401);
    }
  });

  it('rechaza (403) a un rol sin los permisos de mascotas ni órdenes', async () => {
    const { mascota } = await crearEscenario();
    const cookie = await crearSesionConPermisos(app, ['catalogo.ver'], 'catalogo@prueba.test');
    const orden = await crearOrden(mascota.id);
    expect((await ver(cookie, `/api/mascotas/${mascota.id}/foto`)).status).toBe(403);
    expect((await subir(cookie, `/api/mascotas/${mascota.id}/foto`, JPG, 'a.jpg', 'image/jpeg')).status).toBe(403);
    expect((await ver(cookie, `/api/ordenes/${orden.id}/foto`)).status).toBe(403);
    expect((await subir(cookie, `/api/ordenes/${orden.id}/foto`, JPG, 'a.jpg', 'image/jpeg')).status).toBe(403);
  });

  it.each([
    ['Administrador', PERMISOS_ADMIN],
    ['Recepcionista', PERMISOS_RECEPCION],
  ])('permite a %s subir, ver y eliminar ambas fotos', async (rol, permisos) => {
    const { mascota } = await crearEscenario();
    const cookie = await crearSesionConPermisos(app, permisos, `${rol.toLowerCase()}@prueba.test`);
    const orden = await crearOrden(mascota.id);
    for (const ruta of [`/api/mascotas/${mascota.id}/foto`, `/api/ordenes/${orden.id}/foto`]) {
      expect((await subir(cookie, ruta, JPG, 'foto.jpg', 'image/jpeg')).status).toBe(201);
      expect((await ver(cookie, ruta)).status).toBe(200);
      expect((await request(app).delete(ruta).set('Cookie', cookie)).status).toBe(204);
    }
  });

  it('deja ver la foto de la visita con solo mascotas.gestionar (historial de la ficha), pero no cambiarla', async () => {
    const { mascota } = await crearEscenario();
    const admin = await crearSesionConPermisos(app, PERMISOS_ADMIN, 'admin@prueba.test');
    const orden = await crearOrden(mascota.id);
    await subir(admin, `/api/ordenes/${orden.id}/foto`, PNG, 'visita.png', 'image/png');

    const soloMascotas = await crearSesionConPermisos(app, ['mascotas.gestionar'], 'mascotas@prueba.test');
    const respuesta = await ver(soloMascotas, `/api/ordenes/${orden.id}/foto`);
    expect(respuesta.status).toBe(200);
    expect(Buffer.compare(respuesta.body as Buffer, PNG)).toBe(0);
    expect((await subir(soloMascotas, `/api/ordenes/${orden.id}/foto`, JPG, 'a.jpg', 'image/jpeg')).status).toBe(403);
    expect((await request(app).delete(`/api/ordenes/${orden.id}/foto`).set('Cookie', soloMascotas)).status).toBe(403);
  });
});

describe('Validación de archivos', () => {
  it('rechaza PDF, extensiones falsas, contenido que no coincide y la ausencia de archivo', async () => {
    const { mascota } = await crearEscenario();
    const cookie = await crearSesionConPermisos(app, PERMISOS_ADMIN, 'admin@prueba.test');
    const ruta = `/api/mascotas/${mascota.id}/foto`;

    const pdf = await subir(cookie, ruta, PDF, 'foto.pdf', 'application/pdf');
    expect(pdf.status).toBe(415);
    expect(pdf.body.codigo).toBe('TIPO_ARCHIVO_NO_PERMITIDO');
    // Extensión y MIME de imagen, pero el contenido es un PDF.
    expect((await subir(cookie, ruta, PDF, 'foto.jpg', 'image/jpeg')).status).toBe(415);
    // Contenido PNG declarado como JPG.
    expect((await subir(cookie, ruta, PNG, 'foto.jpg', 'image/jpeg')).status).toBe(415);
    // Extensión y MIME en desacuerdo.
    expect((await subir(cookie, ruta, JPG, 'foto.jpg', 'image/png')).status).toBe(415);

    const sinArchivo = await request(app).put(ruta).set('Cookie', cookie);
    expect(sinArchivo.status).toBe(400);
    expect(sinArchivo.body.codigo).toBe('VALIDACION');

    expect(await archivosEn(CARPETA_FOTOS_MASCOTAS)).toHaveLength(0);
  });

  it('rechaza (413) una foto de más de 5 MB', async () => {
    const { mascota } = await crearEscenario();
    const cookie = await crearSesionConPermisos(app, PERMISOS_ADMIN, 'admin@prueba.test');
    const grande = Buffer.concat([JPG, Buffer.alloc(TAMANO_MAXIMO_FOTO_PRIVADA)]);
    const respuesta = await subir(cookie, `/api/mascotas/${mascota.id}/foto`, grande, 'grande.jpg', 'image/jpeg');
    expect(respuesta.status).toBe(413);
    expect(respuesta.body.mensaje).toContain('5 MB');
  });

  it('acepta JPG, PNG y WEBP y los entrega con su tipo y sin caché compartida', async () => {
    const { mascota } = await crearEscenario();
    const cookie = await crearSesionConPermisos(app, PERMISOS_ADMIN, 'admin@prueba.test');
    const ruta = `/api/mascotas/${mascota.id}/foto`;
    for (const [contenido, nombre, mime] of [
      [JPG, 'foto.jpeg', 'image/jpeg'],
      [PNG, 'foto.png', 'image/png'],
      [WEBP, 'foto.webp', 'image/webp'],
    ] as const) {
      expect((await subir(cookie, ruta, contenido, nombre, mime)).status).toBeLessThan(300);
      const respuesta = await ver(cookie, ruta);
      expect(respuesta.headers['content-type']).toBe(mime);
      expect(respuesta.headers['cache-control']).toBe('private, no-store');
      expect(respuesta.headers['x-content-type-options']).toBe('nosniff');
      expect(Buffer.compare(respuesta.body as Buffer, contenido)).toBe(0);
    }
  });
});

describe('Foto de perfil de la mascota', () => {
  it('sube, reemplaza (borrando el archivo anterior) y elimina la foto', async () => {
    const { mascota } = await crearEscenario();
    const cookie = await crearSesionConPermisos(app, PERMISOS_ADMIN, 'admin@prueba.test');
    const ruta = `/api/mascotas/${mascota.id}/foto`;

    const primera = await subir(cookie, ruta, JPG, 'Mi Foto.JPG', 'image/jpeg');
    expect(primera.status).toBe(201);
    expect(primera.body).toMatchObject({ reemplazada: false });
    expect(primera.body.fotoUrl).toMatch(new RegExp(`^/api/mascotas/${mascota.id}/foto\\?v=\\d+$`));
    const [archivoInicial] = await archivosEn(CARPETA_FOTOS_MASCOTAS);
    expect(archivoInicial).toMatch(NOMBRE_MASCOTA);

    const segunda = await subir(cookie, ruta, PNG, 'otra.png', 'image/png');
    expect(segunda.status).toBe(200);
    expect(segunda.body.reemplazada).toBe(true);
    const archivos = await archivosEn(CARPETA_FOTOS_MASCOTAS);
    expect(archivos).toHaveLength(1);
    expect(archivos[0]).not.toBe(archivoInicial);

    const ficha = await request(app).get(`/api/mascotas/${mascota.id}`).set('Cookie', cookie);
    expect(ficha.body.fotoUrl).toBe(segunda.body.fotoUrl);
    const listado = await request(app).get('/api/mascotas').set('Cookie', cookie);
    expect(listado.body.datos[0].fotoUrl).toBe(segunda.body.fotoUrl);

    expect((await request(app).delete(ruta).set('Cookie', cookie)).status).toBe(204);
    expect(await archivosEn(CARPETA_FOTOS_MASCOTAS)).toHaveLength(0);
    expect((await request(app).get(`/api/mascotas/${mascota.id}`).set('Cookie', cookie)).body.fotoUrl).toBeNull();
    expect((await ver(cookie, ruta)).status).toBe(404);
    expect((await request(app).delete(ruta).set('Cookie', cookie)).status).toBe(404);
  });

  it('no deja subir foto a una mascota desactivada, pero sí eliminar la que tenga', async () => {
    const { mascota } = await crearEscenario();
    const cookie = await crearSesionConPermisos(app, PERMISOS_ADMIN, 'admin@prueba.test');
    const ruta = `/api/mascotas/${mascota.id}/foto`;
    await subir(cookie, ruta, JPG, 'foto.jpg', 'image/jpeg');
    await prisma.mascota.update({ where: { id: mascota.id }, data: { activo: false } });

    const rechazo = await subir(cookie, ruta, PNG, 'nueva.png', 'image/png');
    expect(rechazo.status).toBe(409);
    expect((await ver(cookie, ruta)).status).toBe(200);
    expect((await request(app).delete(ruta).set('Cookie', cookie)).status).toBe(204);
  });

  it('responde 404 para una mascota inexistente', async () => {
    const cookie = await crearSesionConPermisos(app, PERMISOS_ADMIN, 'admin@prueba.test');
    expect((await subir(cookie, '/api/mascotas/999999/foto', JPG, 'a.jpg', 'image/jpeg')).status).toBe(404);
    expect((await ver(cookie, '/api/mascotas/999999/foto')).status).toBe(404);
  });
});

describe('Foto de la visita (orden de servicio)', () => {
  it('sube, reemplaza y elimina la foto, también en una orden finalizada', async () => {
    const { mascota } = await crearEscenario();
    const cookie = await crearSesionConPermisos(app, PERMISOS_ADMIN, 'admin@prueba.test');
    const orden = await crearOrden(mascota.id, 'FINALIZADO');
    const ruta = `/api/ordenes/${orden.id}/foto`;

    const primera = await subir(cookie, ruta, JPG, 'visita.jpg', 'image/jpeg');
    expect(primera.status).toBe(201);
    expect((await archivosEn(CARPETA_FOTOS_VISITAS))[0]).toMatch(NOMBRE_VISITA);

    const segunda = await subir(cookie, ruta, WEBP, 'visita.webp', 'image/webp');
    expect(segunda.status).toBe(200);
    expect(await archivosEn(CARPETA_FOTOS_VISITAS)).toHaveLength(1);

    const detalle = await request(app).get(`/api/ordenes/${orden.id}`).set('Cookie', cookie);
    expect(detalle.body).toMatchObject({ fotoUrl: segunda.body.fotoUrl, admiteFoto: true });

    expect((await request(app).delete(ruta).set('Cookie', cookie)).status).toBe(204);
    expect(await archivosEn(CARPETA_FOTOS_VISITAS)).toHaveLength(0);
  });

  it('rechaza la foto en una orden cancelada', async () => {
    const { mascota } = await crearEscenario();
    const cookie = await crearSesionConPermisos(app, PERMISOS_ADMIN, 'admin@prueba.test');
    const orden = await crearOrden(mascota.id, 'CANCELADO');
    const respuesta = await subir(cookie, `/api/ordenes/${orden.id}/foto`, JPG, 'a.jpg', 'image/jpeg');
    expect(respuesta.status).toBe(409);
    expect(await archivosEn(CARPETA_FOTOS_VISITAS)).toHaveLength(0);
    const detalle = await request(app).get(`/api/ordenes/${orden.id}`).set('Cookie', cookie);
    expect(detalle.body.admiteFoto).toBe(false);
  });
});

describe('Historial de la mascota', () => {
  it('devuelve cada visita completa con su foto, en orden cronológico descendente', async () => {
    const { mascota } = await crearEscenario();
    const cookie = await crearSesionConPermisos(app, PERMISOS_RECEPCION, 'recepcion@prueba.test');
    const antigua = await crearOrden(mascota.id, 'FINALIZADO');
    await prisma.ordenServicio.update({ where: { id: antigua.id }, data: { fechaAtencion: new Date('2026-01-10T15:00:00Z') } });
    const reciente = await crearOrden(mascota.id, 'PENDIENTE');
    await subir(cookie, `/api/ordenes/${antigua.id}/foto`, JPG, 'visita.jpg', 'image/jpeg');

    const respuesta = await request(app).get(`/api/mascotas/${mascota.id}/historial`).set('Cookie', cookie);
    expect(respuesta.status).toBe(200);
    expect(respuesta.body.datos.map((orden: { id: number }) => orden.id)).toEqual([reciente.id, antigua.id]);

    const [conFotoNo, conFoto] = respuesta.body.datos;
    expect(conFotoNo.fotoUrl).toBeNull();
    expect(conFoto).toMatchObject({
      estado: 'FINALIZADO',
      observaciones: 'Se dejó secar con calma, se asusta con el secador.',
      total: 90000,
      fotoUrl: expect.stringMatching(new RegExp(`^/api/ordenes/${antigua.id}/foto\\?v=\\d+$`)),
    });
    expect(conFoto.fechaAtencion).toBe('2026-01-10T15:00:00.000Z');
    expect(conFoto.items).toEqual([
      expect.objectContaining({ tipo: 'SERVICIO', descripcion: 'Baño' }),
      expect.objectContaining({
        tipo: 'PAQUETE',
        descripcion: 'Spa completo',
        descuento: 10000,
        incluye: [
          { id: 1, nombre: 'Baño' },
          { id: 3, nombre: 'Corte de uñas' },
        ],
      }),
    ]);
    expect(respuesta.body.resumen).toEqual({ finalizadas: 1, valorFinalizadas: 90000 });
  });
});

describe('Privacidad', () => {
  it('nunca expone fotos en los endpoints públicos', async () => {
    const { mascota } = await crearEscenario();
    const cookie = await crearSesionConPermisos(app, PERMISOS_ADMIN, 'admin@prueba.test');
    const orden = await crearOrden(mascota.id);
    await subir(cookie, `/api/mascotas/${mascota.id}/foto`, JPG, 'perfil.jpg', 'image/jpeg');
    await subir(cookie, `/api/ordenes/${orden.id}/foto`, JPG, 'visita.jpg', 'image/jpeg');

    const catalogo = await request(app).get('/api/publico/catalogo');
    const consulta = await request(app).post('/api/publico/fidelizacion/consultar').send({ documento: '900100' });
    for (const respuesta of [catalogo, consulta]) {
      expect(respuesta.status).toBe(200);
      expect(JSON.stringify(respuesta.body)).not.toMatch(/foto|mascota/i);
    }
    // Las carpetas privadas no se sirven como estáticos.
    const [archivo] = await archivosEn(CARPETA_FOTOS_MASCOTAS);
    for (const ruta of [`/uploads/fotos-mascotas/${archivo}`, `/uploads/privado/fotos-mascotas/${archivo}`]) {
      expect((await request(app).get(ruta)).status).toBe(404);
    }
  });
});
