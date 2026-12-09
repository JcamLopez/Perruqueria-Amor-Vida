import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { v2 as cloudinary } from 'cloudinary';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { esquemaEntorno } from '../src/config/env.js';
import { AlmacenamientoError } from '../src/errors/index.js';
import {
  crearAlmacenamientoLocal,
  crearAlmacenamientoNube,
  leerUrlCloudinary,
} from '../src/services/almacenamiento.service.js';
import { urlPublica } from '../src/services/mapeos.js';

const BASE = 'https://res.cloudinary.com/demo';
const CREDENCIALES = { cloudName: 'demo', apiKey: 'clave', apiSecret: 'secreto' };

let raiz: string;
let publica: string;
let privada: string;

beforeAll(async () => {
  raiz = await mkdtemp(join(tmpdir(), 'almacen-'));
  publica = join(raiz, 'publico', 'galeria');
  privada = join(raiz, 'privado', 'consentimientos');
});
afterAll(() => rm(raiz, { recursive: true, force: true }));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// Simula la subida: guarda las opciones y lo enviado, y responde lo indicado.
function simularSubida(url: string, error?: Error) {
  const llamada: { opciones?: Record<string, unknown>; bytes: Buffer[] } = { bytes: [] };
  vi.spyOn(cloudinary.uploader, 'upload_stream').mockImplementation(((opciones: Record<string, unknown>, responder: (e?: Error, r?: { secure_url: string }) => void) => {
    llamada.opciones = opciones;
    const flujo = new PassThrough();
    flujo.on('data', (parte: Buffer) => llamada.bytes.push(parte));
    flujo.on('end', () => (error ? responder(error) : responder(undefined, { secure_url: url })));
    return flujo;
  }) as never);
  return llamada;
}

describe('almacenamiento local', () => {
  const local = crearAlmacenamientoLocal();

  it('escribe, ubica y borra conservando el nombre como referencia', async () => {
    const referencia = await local.guardar(publica, 'a.png', Buffer.from('imagen'));
    expect(referencia).toBe('a.png');
    expect(await readFile(join(publica, 'a.png'), 'utf8')).toBe('imagen');
    expect(await local.ubicar(publica, 'a.png')).toEqual({ rutaAbsoluta: join(publica, 'a.png') });
    await local.eliminar(publica, 'a.png');
    expect(await local.ubicar(publica, 'a.png')).toBeNull();
  });

  it('no sale de la carpeta ni toma una URL como archivo', async () => {
    await local.guardar(publica, 'b.png', Buffer.from('x'));
    await local.eliminar(privada, '../../publico/galeria/b.png');
    expect(await local.ubicar(publica, 'b.png')).not.toBeNull();
    expect(await local.ubicar(privada, '../../publico/galeria/b.png')).toBeNull();
    expect(await local.ubicar(publica, `${BASE}/image/upload/v1/perruqueria/publico/galeria/b.png`)).toBeNull();
  });
});

describe('almacenamiento en la nube', () => {
  const nube = () => crearAlmacenamientoNube(CREDENCIALES, raiz);

  it('sube las imágenes públicas a su carpeta y devuelve la secure_url', async () => {
    const url = `${BASE}/image/upload/v1/perruqueria/publico/galeria/foto.png`;
    const llamada = simularSubida(url);
    expect(await nube().guardar(publica, 'foto.png', Buffer.from('bytes'))).toBe(url);
    expect(llamada.opciones).toMatchObject({
      public_id: 'perruqueria/publico/galeria/foto',
      resource_type: 'image',
      type: 'upload',
    });
    expect(Buffer.concat(llamada.bytes).toString()).toBe('bytes');
  });

  it.each([
    ['doc.pdf', 'raw', 'perruqueria/privado/consentimientos/doc.pdf'],
    ['doc.jpg', 'image', 'perruqueria/privado/consentimientos/doc'],
  ])('sube %s privado como authenticated (%s) y sin firma en la referencia', async (nombre, recurso, publicId) => {
    const llamada = simularSubida(`${BASE}/${recurso}/authenticated/s--abc123--/v1/perruqueria/privado/consentimientos/${nombre}`);
    const referencia = await nube().guardar(privada, nombre, Buffer.from('x'));
    expect(llamada.opciones).toMatchObject({ public_id: publicId, resource_type: recurso, type: 'authenticated' });
    expect(referencia).toBe(`${BASE}/${recurso}/authenticated/v1/perruqueria/privado/consentimientos/${nombre}`);
  });

  it('convierte los fallos de subida en AlmacenamientoError', async () => {
    simularSubida('', new Error('sin red'));
    await expect(nube().guardar(publica, 'foto.png', Buffer.from('x'))).rejects.toBeInstanceOf(AlmacenamientoError);
  });

  it.each([
    ['raw', 'doc.pdf', 'perruqueria/privado/consentimientos/doc.pdf', null],
    ['image', 'doc.jpg', 'perruqueria/privado/consentimientos/doc', 'jpg'],
  ])('descarga el privado %s con una URL firmada y temporal', async (recurso, nombre, publicId, formato) => {
    const pedir = vi.fn().mockResolvedValue(new Response('contenido'));
    vi.stubGlobal('fetch', pedir);
    const referencia = `${BASE}/${recurso}/authenticated/v1/perruqueria/privado/consentimientos/${nombre}`;

    expect(await nube().ubicar(privada, referencia)).toEqual({ contenido: Buffer.from('contenido') });

    const url = new URL(pedir.mock.calls[0]?.[0] as string);
    expect(url.hostname).toBe('api.cloudinary.com');
    expect(url.pathname).toBe(`/v1_1/demo/${recurso}/download`);
    expect(url.searchParams.get('public_id')).toBe(publicId);
    expect(url.searchParams.get('type')).toBe('authenticated');
    expect(url.searchParams.get('format')).toBe(formato);
    expect(url.searchParams.get('signature')).toBeTruthy();
    expect(Number(url.searchParams.get('expires_at'))).toBeLessThanOrEqual(Math.floor(Date.now() / 1000) + 60);
    expect(url.toString()).not.toContain('secreto');
  });

  it('distingue un archivo inexistente de un fallo del servicio', async () => {
    const referencia = `${BASE}/raw/authenticated/v1/perruqueria/privado/consentimientos/doc.pdf`;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 404 })));
    expect(await nube().ubicar(privada, referencia)).toBeNull();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 401 })));
    await expect(nube().ubicar(privada, referencia)).rejects.toBeInstanceOf(AlmacenamientoError);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('sin red')));
    await expect(nube().ubicar(privada, referencia)).rejects.toBeInstanceOf(AlmacenamientoError);
  });

  it('borra con el tipo de recurso y de entrega correctos', async () => {
    const destruir = vi.spyOn(cloudinary.uploader, 'destroy').mockImplementation(((_id: string, _o: unknown, responder: (e?: unknown) => void) => {
      responder();
      return Promise.resolve();
    }) as never);
    await nube().eliminar(privada, `${BASE}/raw/authenticated/v1/perruqueria/privado/consentimientos/doc.pdf`);
    expect(destruir).toHaveBeenCalledWith(
      'perruqueria/privado/consentimientos/doc.pdf',
      expect.objectContaining({ resource_type: 'raw', type: 'authenticated', invalidate: true }),
      expect.any(Function),
    );
  });

  it('no toca recursos de otra nube, otro dominio u otra carpeta', async () => {
    const destruir = vi.spyOn(cloudinary.uploader, 'destroy');
    const pedir = vi.fn();
    vi.stubGlobal('fetch', pedir);
    for (const ajena of [
      'https://res.cloudinary.com/otra/image/upload/v1/perruqueria/privado/consentimientos/a.jpg',
      'https://ejemplo.com/demo/image/upload/v1/perruqueria/privado/consentimientos/a.jpg',
      `${BASE}/image/upload/v1/perruqueria/publico/galeria/a.jpg`,
    ]) {
      await nube().eliminar(privada, ajena);
      expect(await nube().ubicar(privada, ajena)).toBeNull();
    }
    expect(destruir).not.toHaveBeenCalled();
    expect(pedir).not.toHaveBeenCalled();
  });

  it('atiende en disco las referencias antiguas sin URL', async () => {
    await crearAlmacenamientoLocal().guardar(publica, 'antigua.png', Buffer.from('x'));
    expect(await nube().ubicar(publica, 'antigua.png')).toEqual({ rutaAbsoluta: join(publica, 'antigua.png') });
  });

  it('lee identificadores con y sin versión', () => {
    expect(leerUrlCloudinary(`${BASE}/image/upload/perruqueria/publico/catalogo/x.webp`, 'demo')).toEqual({
      publicId: 'perruqueria/publico/catalogo/x',
      recurso: 'image',
      entrega: 'upload',
    });
    expect(leerUrlCloudinary('no-es-url', 'demo')).toBeNull();
  });
});

describe('compatibilidad de URLs y variables de entorno', () => {
  it('las URLs completas pasan tal cual y los nombres reciben el prefijo', () => {
    expect(urlPublica('/uploads/galeria', 'a.png')).toBe('/uploads/galeria/a.png');
    expect(urlPublica('/uploads/galeria', `${BASE}/a.png`)).toBe(`${BASE}/a.png`);
    expect(urlPublica('/uploads/galeria', null)).toBeNull();
  });

  const validar = (extra: Record<string, string>) =>
    esquemaEntorno.safeParse({
      DATABASE_URL: 'mysql://u:p@localhost:3306/x_test',
      FRONTEND_URL: 'http://localhost:5173',
      JWT_SECRET: 'x'.repeat(32),
      ...extra,
    });

  it('exige las tres variables de Cloudinary o ninguna', () => {
    expect(validar({}).success).toBe(true);
    expect(validar({ CLOUDINARY_CLOUD_NAME: '', CLOUDINARY_API_KEY: '' }).success).toBe(true);
    expect(validar({ CLOUDINARY_CLOUD_NAME: 'demo' }).success).toBe(false);
    expect(
      validar({ CLOUDINARY_CLOUD_NAME: 'demo', CLOUDINARY_API_KEY: 'a', CLOUDINARY_API_SECRET: 'b' }).success,
    ).toBe(true);
  });
});
