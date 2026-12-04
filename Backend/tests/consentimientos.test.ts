import { existsSync } from 'node:fs';
import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { CARPETA_CONSENTIMIENTOS, TAMANO_MAXIMO_CONSENTIMIENTO } from '../src/config/multer.js';
import { prisma } from '../src/config/prisma.js';
import { crearSesionConPermisos, limpiarBaseDeDatos } from './helpers/fixtures.js';

// Contenidos sintéticos con la firma binaria real de cada formato.
const PDF = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.from('contenido de prueba del consentimiento')]);
const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('datos png de prueba'),
]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('datos jpg de prueba')]);

const NOMBRE_GENERADO = /^mascota-\d+-[0-9a-f-]{36}\.(pdf|jpg|png)$/;

beforeEach(async () => {
  await limpiarBaseDeDatos();
  await rm(CARPETA_CONSENTIMIENTOS, { recursive: true, force: true });
});

afterAll(async () => {
  await rm(CARPETA_CONSENTIMIENTOS, { recursive: true, force: true });
  await prisma.$disconnect();
});

function sesionMascotas() {
  return crearSesionConPermisos(app, ['mascotas.gestionar'], 'mascotas@prueba.test');
}

let consecutivoDocumento = 0;

async function crearMascota(datos: { nombre?: string; activo?: boolean } = {}) {
  const propietario = await prisma.propietario.create({
    data: { documento: String(100000 + ++consecutivoDocumento), nombreCompleto: 'Laura Gómez', telefono: '3001234567', direccion: 'Calle 10 # 4-21' },
  });
  return prisma.mascota.create({
    data: {
      propietarioId: propietario.id,
      nombre: datos.nombre ?? 'Señor Bigotes',
      especie: 'GATO',
      activo: datos.activo ?? true,
    },
  });
}

function subir(cookie: string, mascotaId: number, contenido: Buffer, nombre: string, tipo: string) {
  return request(app)
    .post(`/api/mascotas/${mascotaId}/consentimiento`)
    .set('Cookie', cookie)
    .attach('archivo', contenido, { filename: nombre, contentType: tipo });
}

// Lee la respuesta como binario sin importar el Content-Type.
function descargar(cookie: string, mascotaId: number, query: Record<string, string> = {}) {
  return request(app)
    .get(`/api/mascotas/${mascotaId}/consentimiento`)
    .query(query)
    .set('Cookie', cookie)
    .buffer(true)
    .parse((respuesta, callback) => {
      const partes: Buffer[] = [];
      respuesta.on('data', (parte: Buffer) => partes.push(parte));
      respuesta.on('end', () => callback(null, Buffer.concat(partes)));
    });
}

async function archivosGuardados(): Promise<string[]> {
  return existsSync(CARPETA_CONSENTIMIENTOS) ? readdir(CARPETA_CONSENTIMIENTOS) : [];
}

describe('Subida de consentimiento informado', () => {
  it('guarda un PDF válido con nombre generado en el servidor y registra la fecha', async () => {
    const cookie = await sesionMascotas();
    const mascota = await crearMascota();

    const antes = Date.now();
    const respuesta = await subir(cookie, mascota.id, PDF, 'Consentimiento Firmado.PDF', 'application/pdf');

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({
      reemplazado: false,
      consentimiento: { tieneConsentimiento: true, tipo: 'pdf' },
    });
    expect(new Date(respuesta.body.consentimiento.fechaCarga).getTime()).toBeGreaterThanOrEqual(antes - 1000);
    expect(JSON.stringify(respuesta.body)).not.toContain('mascota-');

    const guardada = await prisma.mascota.findUniqueOrThrow({ where: { id: mascota.id } });
    expect(guardada.consentimientoRuta).toMatch(NOMBRE_GENERADO);
    expect(guardada.consentimientoFecha).not.toBeNull();
    expect(await archivosGuardados()).toEqual([guardada.consentimientoRuta]);
  });

  it('acepta JPG, JPEG y PNG', async () => {
    const cookie = await sesionMascotas();

    const casos: Array<[Buffer, string, string, string]> = [
      [JPG, 'foto.jpg', 'image/jpeg', 'jpg'],
      [JPG, 'foto.jpeg', 'image/jpeg', 'jpg'],
      [PNG, 'escaneo.png', 'image/png', 'png'],
    ];
    for (const [contenido, nombre, mime, tipo] of casos) {
      const mascota = await crearMascota({ nombre: `Mascota ${nombre}` });
      const respuesta = await subir(cookie, mascota.id, contenido, nombre, mime);
      expect(respuesta.status).toBe(201);
      expect(respuesta.body.consentimiento.tipo).toBe(tipo);
    }
  });

  it('reemplaza el consentimiento: actualiza la referencia y elimina el archivo anterior', async () => {
    const cookie = await sesionMascotas();
    const mascota = await crearMascota();

    await subir(cookie, mascota.id, PDF, 'original.pdf', 'application/pdf');
    const anterior = (await prisma.mascota.findUniqueOrThrow({ where: { id: mascota.id } })).consentimientoRuta;
    expect(anterior).not.toBeNull();

    const reemplazo = await subir(cookie, mascota.id, PNG, 'nuevo.png', 'image/png');
    expect(reemplazo.status).toBe(200);
    expect(reemplazo.body).toMatchObject({ reemplazado: true, consentimiento: { tipo: 'png' } });

    const actual = (await prisma.mascota.findUniqueOrThrow({ where: { id: mascota.id } })).consentimientoRuta;
    expect(actual).toMatch(NOMBRE_GENERADO);
    expect(actual).not.toBe(anterior);
    expect(existsSync(join(CARPETA_CONSENTIMIENTOS, anterior ?? ''))).toBe(false);
    expect(await archivosGuardados()).toEqual([actual]);
  });

  it('ignora el nombre original para evitar path traversal', async () => {
    const cookie = await sesionMascotas();
    const mascota = await crearMascota();

    const respuesta = await subir(cookie, mascota.id, PDF, '../../evil.pdf', 'application/pdf');
    expect(respuesta.status).toBe(201);

    const guardada = await prisma.mascota.findUniqueOrThrow({ where: { id: mascota.id } });
    expect(guardada.consentimientoRuta).toMatch(NOMBRE_GENERADO);
    expect(existsSync(join(CARPETA_CONSENTIMIENTOS, '..', '..', 'evil.pdf'))).toBe(false);
  });
});

describe('Rechazos de archivos de consentimiento', () => {
  it('rechaza extensiones y tipos MIME no permitidos con 415', async () => {
    const cookie = await sesionMascotas();
    const mascota = await crearMascota();

    const casos: Array<[Buffer, string, string]> = [
      [Buffer.from('texto plano'), 'notas.txt', 'text/plain'],
      [Buffer.from('MZ ejecutable'), 'programa.exe', 'application/octet-stream'],
      [PDF, 'documento.pdf', 'image/png'], // MIME declarado distinto a la extensión
      [PNG, 'imagen.gif', 'image/gif'],
    ];
    for (const [contenido, nombre, mime] of casos) {
      const respuesta = await subir(cookie, mascota.id, contenido, nombre, mime);
      expect(respuesta.status).toBe(415);
      expect(respuesta.body.codigo).toBe('TIPO_ARCHIVO_NO_PERMITIDO');
    }
    expect(await archivosGuardados()).toEqual([]);
  });

  it('rechaza con 415 cuando el contenido real no corresponde a la extensión', async () => {
    const cookie = await sesionMascotas();
    const mascota = await crearMascota();

    const pdfFalso = await subir(cookie, mascota.id, Buffer.from('no soy un pdf'), 'falso.pdf', 'application/pdf');
    expect(pdfFalso.status).toBe(415);

    const pngConPdf = await subir(cookie, mascota.id, PDF, 'disfrazado.png', 'image/png');
    expect(pngConPdf.status).toBe(415);
    expect(pngConPdf.body.mensaje).toContain('no coincide con su extensión');

    expect(await archivosGuardados()).toEqual([]);
    expect((await prisma.mascota.findUniqueOrThrow({ where: { id: mascota.id } })).consentimientoRuta).toBeNull();
  });

  it('rechaza con 413 un archivo que supera 5 MB', async () => {
    const cookie = await sesionMascotas();
    const mascota = await crearMascota();
    const grande = Buffer.concat([PDF, Buffer.alloc(TAMANO_MAXIMO_CONSENTIMIENTO + 1 - PDF.length)]);

    const respuesta = await subir(cookie, mascota.id, grande, 'grande.pdf', 'application/pdf');
    expect(respuesta.status).toBe(413);
    expect(respuesta.body.codigo).toBe('ARCHIVO_DEMASIADO_GRANDE');
    expect(await archivosGuardados()).toEqual([]);
  });

  it('acepta un archivo de exactamente 5 MB', async () => {
    const cookie = await sesionMascotas();
    const mascota = await crearMascota();
    const limite = Buffer.concat([PDF, Buffer.alloc(TAMANO_MAXIMO_CONSENTIMIENTO - PDF.length)]);

    const respuesta = await subir(cookie, mascota.id, limite, 'limite.pdf', 'application/pdf');
    expect(respuesta.status).toBe(201);
  });

  it('responde 400 si no se adjunta archivo o se usa otro campo', async () => {
    const cookie = await sesionMascotas();
    const mascota = await crearMascota();

    const sinArchivo = await request(app).post(`/api/mascotas/${mascota.id}/consentimiento`).set('Cookie', cookie);
    expect(sinArchivo.status).toBe(400);
    expect(sinArchivo.body.codigo).toBe('VALIDACION');

    const otroCampo = await request(app)
      .post(`/api/mascotas/${mascota.id}/consentimiento`)
      .set('Cookie', cookie)
      .attach('documento', PDF, { filename: 'c.pdf', contentType: 'application/pdf' });
    expect(otroCampo.status).toBe(400);
    expect(otroCampo.body.codigo).toBe('CARGA_ARCHIVO_INVALIDA');
  });

  it('responde 404 para una mascota inexistente y 409 para una mascota desactivada', async () => {
    const cookie = await sesionMascotas();
    const inexistente = await subir(cookie, 999999, PDF, 'c.pdf', 'application/pdf');
    expect(inexistente.status).toBe(404);

    const inactiva = await crearMascota({ activo: false });
    const respuesta = await subir(cookie, inactiva.id, PDF, 'c.pdf', 'application/pdf');
    expect(respuesta.status).toBe(409);
    expect(await archivosGuardados()).toEqual([]);
  });
});

describe('Consulta y descarga de consentimiento', () => {
  it('informa el estado del consentimiento (también en el detalle de la mascota)', async () => {
    const cookie = await sesionMascotas();
    const mascota = await crearMascota();

    const sin = await request(app).get(`/api/mascotas/${mascota.id}/consentimiento/estado`).set('Cookie', cookie);
    expect(sin.status).toBe(200);
    expect(sin.body).toEqual({ tieneConsentimiento: false, fechaCarga: null, tipo: null });

    await subir(cookie, mascota.id, JPG, 'c.jpg', 'image/jpeg');
    const con = await request(app).get(`/api/mascotas/${mascota.id}/consentimiento/estado`).set('Cookie', cookie);
    expect(con.body).toMatchObject({ tieneConsentimiento: true, tipo: 'jpg' });
    expect(con.body.fechaCarga).not.toBeNull();

    const detalle = await request(app).get(`/api/mascotas/${mascota.id}`).set('Cookie', cookie);
    expect(detalle.body.consentimiento).toEqual(con.body);
    expect(detalle.body).not.toHaveProperty('consentimientoRuta');
  });

  it('entrega el archivo en línea con el tipo correcto y sin caché', async () => {
    const cookie = await sesionMascotas();
    const mascota = await crearMascota();
    await subir(cookie, mascota.id, PDF, 'c.pdf', 'application/pdf');

    const respuesta = await descargar(cookie, mascota.id);
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers['content-type']).toContain('application/pdf');
    expect(respuesta.headers['content-disposition']).toBe(
      `inline; filename="consentimiento-senor-bigotes-${mascota.id}.pdf"`,
    );
    expect(respuesta.headers['cache-control']).toBe('private, no-store');
    expect(respuesta.headers['x-content-type-options']).toBe('nosniff');
    expect(Buffer.compare(respuesta.body as Buffer, PDF)).toBe(0);
  });

  it('fuerza la descarga con ?descargar=true', async () => {
    const cookie = await sesionMascotas();
    const mascota = await crearMascota();
    await subir(cookie, mascota.id, PNG, 'c.png', 'image/png');

    const respuesta = await descargar(cookie, mascota.id, { descargar: 'true' });
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers['content-type']).toContain('image/png');
    expect(respuesta.headers['content-disposition']).toMatch(/^attachment; filename="consentimiento-.+\.png"$/);
    expect(Buffer.compare(respuesta.body as Buffer, PNG)).toBe(0);
  });

  it('permite descargar el consentimiento de una mascota desactivada (historial)', async () => {
    const cookie = await sesionMascotas();
    const mascota = await crearMascota();
    await subir(cookie, mascota.id, PDF, 'c.pdf', 'application/pdf');
    await prisma.mascota.update({ where: { id: mascota.id }, data: { activo: false } });

    const respuesta = await descargar(cookie, mascota.id);
    expect(respuesta.status).toBe(200);
  });

  it('responde 404 si la mascota no tiene consentimiento o el archivo ya no existe', async () => {
    const cookie = await sesionMascotas();
    const mascota = await crearMascota();

    const sin = await descargar(cookie, mascota.id);
    expect(sin.status).toBe(404);

    await prisma.mascota.update({
      where: { id: mascota.id },
      data: { consentimientoRuta: 'mascota-1-perdido.pdf', consentimientoFecha: new Date() },
    });
    const perdido = await descargar(cookie, mascota.id);
    expect(perdido.status).toBe(404);
  });

  it('nunca resuelve rutas fuera de la carpeta privada aunque la BD tenga una ruta manipulada', async () => {
    const cookie = await sesionMascotas();
    const mascota = await crearMascota();
    await prisma.mascota.update({
      where: { id: mascota.id },
      data: { consentimientoRuta: '../../../package.json', consentimientoFecha: new Date() },
    });

    const respuesta = await descargar(cookie, mascota.id);
    expect(respuesta.status).toBe(404);
  });

  it('no expone la carpeta privada como archivos estáticos', async () => {
    const cookie = await sesionMascotas();
    const mascota = await crearMascota();
    await subir(cookie, mascota.id, PDF, 'c.pdf', 'application/pdf');
    const ruta = (await prisma.mascota.findUniqueOrThrow({ where: { id: mascota.id } })).consentimientoRuta;

    const respuesta = await request(app).get(`/uploads/privado/consentimientos/${ruta ?? ''}`);
    expect(respuesta.status).toBe(404);
  });
});

describe('Permisos de consentimientos', () => {
  it('responde 401 sin sesión al subir, consultar o descargar', async () => {
    const mascota = await crearMascota();
    const respuestas = await Promise.all([
      request(app)
        .post(`/api/mascotas/${mascota.id}/consentimiento`)
        .attach('archivo', PDF, { filename: 'c.pdf', contentType: 'application/pdf' }),
      request(app).get(`/api/mascotas/${mascota.id}/consentimiento`),
      request(app).get(`/api/mascotas/${mascota.id}/consentimiento/estado`),
    ]);
    for (const respuesta of respuestas) {
      expect(respuesta.status).toBe(401);
    }
    expect(await archivosGuardados()).toEqual([]);
  });

  it('responde 403 a un rol sin mascotas.gestionar', async () => {
    const autorizado = await sesionMascotas();
    const mascota = await crearMascota();
    await subir(autorizado, mascota.id, PDF, 'c.pdf', 'application/pdf');

    const cookie = await crearSesionConPermisos(app, ['propietarios.gestionar'], 'recepcion@prueba.test');
    const subida = await subir(cookie, mascota.id, PNG, 'c.png', 'image/png');
    const descarga = await descargar(cookie, mascota.id);
    const estado = await request(app).get(`/api/mascotas/${mascota.id}/consentimiento/estado`).set('Cookie', cookie);

    expect([subida.status, descarga.status, estado.status]).toEqual([403, 403, 403]);
    expect((await archivosGuardados()).length).toBe(1);
  });
});
