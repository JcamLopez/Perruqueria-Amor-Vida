import { existsSync } from 'node:fs';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import {
  CARPETA_CONSENTIMIENTOS,
  CARPETA_IMAGENES_CATALOGO,
  TAMANO_MAXIMO_IMAGEN_CATALOGO,
} from '../src/config/multer.js';
import { prisma } from '../src/config/prisma.js';
import { crearSesionConPermisos, limpiarBaseDeDatos } from './helpers/fixtures.js';

// Contenidos sintéticos con la firma binaria real de cada formato.
const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('datos png de prueba'),
]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('datos jpg de prueba')]);
const WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.from([0x24, 0x00, 0x00, 0x00]),
  Buffer.from('WEBPVP8 datos webp de prueba'),
]);

const NOMBRE_GENERADO = /^servicio-\d+-[0-9a-f-]{36}\.(jpg|png|webp)$/;

const datosBase = {
  nombre: 'Baño completo',
  descripcion: 'Baño con champú hipoalergénico y secado',
  precio: 35000,
  activo: true,
  visiblePublico: true,
};

beforeEach(async () => {
  await limpiarBaseDeDatos();
  await rm(CARPETA_IMAGENES_CATALOGO, { recursive: true, force: true });
});

afterAll(async () => {
  await rm(CARPETA_IMAGENES_CATALOGO, { recursive: true, force: true });
  await prisma.$disconnect();
});

function sesionGestor() {
  return crearSesionConPermisos(app, ['catalogo.ver', 'servicios.gestionar'], 'servicios@prueba.test');
}

function sesionLector() {
  return crearSesionConPermisos(app, ['catalogo.ver'], 'lector@prueba.test');
}

async function crearServicioApi(cookie: string, datos: Record<string, unknown> = datosBase) {
  const respuesta = await request(app).post('/api/servicios').set('Cookie', cookie).send(datos);
  expect(respuesta.status).toBe(201);
  return respuesta.body as { id: number; nombre: string; imagenUrl: string | null };
}

type DetalleValidacion = { campo: string; mensaje: string };

async function erroresAlCrear(cookie: string, datos: Record<string, unknown>): Promise<DetalleValidacion[]> {
  const respuesta = await request(app).post('/api/servicios').set('Cookie', cookie).send(datos);
  expect(respuesta.status).toBe(400);
  expect(respuesta.body.codigo).toBe('VALIDACION');
  return respuesta.body.detalles as DetalleValidacion[];
}

function subirImagen(cookie: string, id: number, contenido: Buffer, nombre: string, tipo: string) {
  return request(app)
    .post(`/api/servicios/${id}/imagen`)
    .set('Cookie', cookie)
    .attach('imagen', contenido, { filename: nombre, contentType: tipo });
}

async function imagenesGuardadas(): Promise<string[]> {
  return existsSync(CARPETA_IMAGENES_CATALOGO) ? readdir(CARPETA_IMAGENES_CATALOGO) : [];
}

describe('Permisos del catálogo de servicios', () => {
  it('exige sesión', async () => {
    const respuesta = await request(app).get('/api/servicios');
    expect(respuesta.status).toBe(401);
  });

  it('exige catalogo.ver para consultar', async () => {
    const cookie = await crearSesionConPermisos(app, ['servicios.gestionar'], 'sin-ver@prueba.test');
    expect((await request(app).get('/api/servicios').set('Cookie', cookie)).status).toBe(403);
  });

  it('un usuario con solo catalogo.ver consulta pero no puede gestionar', async () => {
    const gestor = await sesionGestor();
    const servicio = await crearServicioApi(gestor);
    const lector = await sesionLector();

    expect((await request(app).get('/api/servicios').set('Cookie', lector)).status).toBe(200);
    expect((await request(app).get(`/api/servicios/${servicio.id}`).set('Cookie', lector)).status).toBe(200);

    const intentos = [
      request(app).post('/api/servicios').set('Cookie', lector).send({ ...datosBase, nombre: 'Otro servicio' }),
      request(app).put(`/api/servicios/${servicio.id}`).set('Cookie', lector).send(datosBase),
      request(app).patch(`/api/servicios/${servicio.id}/estado`).set('Cookie', lector).send({ activo: false }),
      subirImagen(lector, servicio.id, PNG, 'foto.png', 'image/png'),
      request(app).delete(`/api/servicios/${servicio.id}/imagen`).set('Cookie', lector),
    ];
    for (const respuesta of await Promise.all(intentos)) {
      expect(respuesta.status).toBe(403);
    }
    expect(await imagenesGuardadas()).toEqual([]);
  });
});

describe('Creación y edición de servicios', () => {
  it('crea un servicio recortando espacios y devuelve el precio como número', async () => {
    const cookie = await sesionGestor();
    const respuesta = await request(app)
      .post('/api/servicios')
      .set('Cookie', cookie)
      .send({ nombre: '  Corte de uñas  ', descripcion: '   ', precio: 12000.5 });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toEqual({
      id: expect.any(Number),
      nombre: 'Corte de uñas',
      descripcion: null,
      precio: 12000.5,
      imagenUrl: null,
      // Sin duración en el cuerpo, toma la de por defecto.
      duracionMinutos: 60,
      visiblePublico: true,
      activo: true,
    });
  });

  it('valida nombre, precio, booleanos y campos no permitidos', async () => {
    const cookie = await sesionGestor();

    const sinDatos = await erroresAlCrear(cookie, {});
    expect(sinDatos.map((detalle) => detalle.campo).sort()).toEqual(['nombre', 'precio']);

    const casos: Array<[Record<string, unknown>, string, string]> = [
      [{ ...datosBase, nombre: 'Ba' }, 'nombre', 'al menos 3'],
      [{ ...datosBase, nombre: 'x'.repeat(101) }, 'nombre', '100'],
      [{ ...datosBase, precio: 0 }, 'precio', 'mayor que cero'],
      [{ ...datosBase, precio: -500 }, 'precio', 'mayor que cero'],
      [{ ...datosBase, precio: '30000' }, 'precio', 'número'],
      [{ ...datosBase, precio: 100.123 }, 'precio', '2 decimales'],
      [{ ...datosBase, precio: 10_000_000_000 }, 'precio', 'máximo'],
      [{ ...datosBase, descripcion: 'x'.repeat(1001) }, 'descripcion', '1000'],
      [{ ...datosBase, activo: 'si' }, 'activo', 'verdadero o falso'],
      [{ ...datosBase, visiblePublico: 1 }, 'visiblePublico', 'verdadero o falso'],
    ];
    for (const [datos, campo, fragmento] of casos) {
      const detalles = await erroresAlCrear(cookie, datos);
      const detalle = detalles.find((item) => item.campo === campo);
      expect(detalle?.mensaje, `${campo}: ${JSON.stringify(datos[campo])}`).toContain(fragmento);
    }

    const extra = await erroresAlCrear(cookie, { ...datosBase, imagenUrl: '/otra.png' });
    expect(extra[0]?.mensaje).toContain('Campo no permitido: imagenUrl');
  });

  it('impide nombres repetidos sin distinguir mayúsculas, al crear y al editar', async () => {
    const cookie = await sesionGestor();
    const bano = await crearServicioApi(cookie);
    const otro = await crearServicioApi(cookie, { ...datosBase, nombre: 'Peluquería' });

    const duplicado = await request(app)
      .post('/api/servicios')
      .set('Cookie', cookie)
      .send({ ...datosBase, nombre: 'BAÑO COMPLETO' });
    expect(duplicado.status).toBe(409);
    expect(duplicado.body.codigo).toBe('NOMBRE_DUPLICADO');
    expect(duplicado.body.detalles).toEqual([{ campo: 'nombre', mensaje: 'Ya existe un servicio con este nombre' }]);

    const edicion = await request(app)
      .put(`/api/servicios/${otro.id}`)
      .set('Cookie', cookie)
      .send({ ...datosBase, nombre: 'Baño completo' });
    expect(edicion.status).toBe(409);

    // Conservar su propio nombre sí es válido.
    const mismo = await request(app)
      .put(`/api/servicios/${bano.id}`)
      .set('Cookie', cookie)
      .send({ ...datosBase, precio: 40000 });
    expect(mismo.status).toBe(200);
    expect(mismo.body.precio).toBe(40000);
  });

  it('edita todos los campos con PUT y exige el cuerpo completo', async () => {
    const cookie = await sesionGestor();
    const servicio = await crearServicioApi(cookie);

    const respuesta = await request(app).put(`/api/servicios/${servicio.id}`).set('Cookie', cookie).send({
      nombre: 'Baño premium',
      descripcion: '',
      precio: 45000,
      activo: false,
      visiblePublico: false,
    });
    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toMatchObject({
      nombre: 'Baño premium',
      descripcion: null,
      precio: 45000,
      activo: false,
      visiblePublico: false,
    });

    const incompleto = await request(app)
      .put(`/api/servicios/${servicio.id}`)
      .set('Cookie', cookie)
      .send({ nombre: 'Baño premium' });
    expect(incompleto.status).toBe(400);
    const campos = (incompleto.body.detalles as DetalleValidacion[]).map((detalle) => detalle.campo).sort();
    expect(campos).toEqual(['activo', 'precio', 'visiblePublico']);
  });

  it('responde 404 para un servicio inexistente y 400 para un id no numérico', async () => {
    const cookie = await sesionGestor();
    expect((await request(app).get('/api/servicios/999999').set('Cookie', cookie)).status).toBe(404);
    expect((await request(app).put('/api/servicios/999999').set('Cookie', cookie).send(datosBase)).status).toBe(404);
    expect((await request(app).get('/api/servicios/abc').set('Cookie', cookie)).status).toBe(400);
  });
});

describe('Listado de servicios', () => {
  async function sembrar(cookie: string) {
    await crearServicioApi(cookie, { ...datosBase, nombre: 'Peluquería', precio: 50000, descripcion: 'Corte de raza' });
    await crearServicioApi(cookie, { ...datosBase, nombre: 'Baño', precio: 30000, descripcion: null });
    await crearServicioApi(cookie, {
      ...datosBase,
      nombre: 'Limpieza de oídos',
      precio: 10000,
      visiblePublico: false,
      descripcion: 'Incluye corte de pelo interno',
    });
    await crearServicioApi(cookie, { ...datosBase, nombre: 'Tintura pet-safe', precio: 60000, activo: false });
  }

  it('lista paginado y ordenado por nombre por defecto', async () => {
    const cookie = await sesionGestor();
    await sembrar(cookie);

    const respuesta = await request(app).get('/api/servicios').query({ porPagina: 2 }).set('Cookie', cookie);
    expect(respuesta.status).toBe(200);
    expect(respuesta.body.total).toBe(4);
    expect(respuesta.body.pagina).toBe(1);
    expect(respuesta.body.porPagina).toBe(2);
    expect(respuesta.body.datos.map((s: { nombre: string }) => s.nombre)).toEqual(['Baño', 'Limpieza de oídos']);

    const segunda = await request(app).get('/api/servicios').query({ porPagina: 2, pagina: 2 }).set('Cookie', cookie);
    expect(segunda.body.datos.map((s: { nombre: string }) => s.nombre)).toEqual(['Peluquería', 'Tintura pet-safe']);
  });

  it('ordena por precio descendente', async () => {
    const cookie = await sesionGestor();
    await sembrar(cookie);
    const respuesta = await request(app)
      .get('/api/servicios')
      .query({ orden: 'precio', direccion: 'desc' })
      .set('Cookie', cookie);
    expect(respuesta.body.datos.map((s: { precio: number }) => s.precio)).toEqual([60000, 50000, 30000, 10000]);
  });

  it('filtra por búsqueda (nombre o descripción), estado y visibilidad', async () => {
    const cookie = await sesionGestor();
    await sembrar(cookie);

    async function nombres(query: Record<string, string>) {
      const respuesta = await request(app).get('/api/servicios').query(query).set('Cookie', cookie);
      expect(respuesta.status).toBe(200);
      return respuesta.body.datos.map((s: { nombre: string }) => s.nombre) as string[];
    }

    expect(await nombres({ busqueda: 'corte' })).toEqual(['Limpieza de oídos', 'Peluquería']);
    expect(await nombres({ activo: 'false' })).toEqual(['Tintura pet-safe']);
    expect(await nombres({ visiblePublico: 'false' })).toEqual(['Limpieza de oídos']);
    expect(await nombres({ activo: 'true', visiblePublico: 'true' })).toEqual(['Baño', 'Peluquería']);
    expect(await nombres({ busqueda: '   ' })).toHaveLength(4);
  });

  it('rechaza parámetros de consulta inválidos', async () => {
    const cookie = await sesionGestor();
    const casos = [{ activo: 'si' }, { visiblePublico: '1' }, { orden: 'id' }, { direccion: 'arriba' }, { porPagina: '500' }];
    for (const query of casos) {
      const respuesta = await request(app).get('/api/servicios').query(query).set('Cookie', cookie);
      expect(respuesta.status, JSON.stringify(query)).toBe(400);
    }
  });
});

describe('Estado del servicio (borrado lógico)', () => {
  it('desactiva y reactiva sin eliminar el registro', async () => {
    const cookie = await sesionGestor();
    const servicio = await crearServicioApi(cookie);

    const desactivar = await request(app)
      .patch(`/api/servicios/${servicio.id}/estado`)
      .set('Cookie', cookie)
      .send({ activo: false });
    expect(desactivar.status).toBe(200);
    expect(desactivar.body.activo).toBe(false);
    expect(await prisma.servicio.count({ where: { id: servicio.id } })).toBe(1);

    const activar = await request(app)
      .patch(`/api/servicios/${servicio.id}/estado`)
      .set('Cookie', cookie)
      .send({ activo: true });
    expect(activar.body.activo).toBe(true);

    const invalido = await request(app)
      .patch(`/api/servicios/${servicio.id}/estado`)
      .set('Cookie', cookie)
      .send({ activo: 'no' });
    expect(invalido.status).toBe(400);
  });

  it('no existe una ruta para eliminar servicios físicamente', async () => {
    const cookie = await sesionGestor();
    const servicio = await crearServicioApi(cookie);
    const respuesta = await request(app).delete(`/api/servicios/${servicio.id}`).set('Cookie', cookie);
    expect(respuesta.status).toBe(404);
    expect(await prisma.servicio.count({ where: { id: servicio.id } })).toBe(1);
  });
});

describe('Imagen del servicio', () => {
  it('sube JPG, JPEG, PNG y WEBP con nombre generado y URL pública', async () => {
    const cookie = await sesionGestor();
    const casos: Array<[Buffer, string, string, string]> = [
      [JPG, 'foto.jpg', 'image/jpeg', '.jpg'],
      [JPG, 'foto.JPEG', 'image/jpeg', '.jpg'],
      [PNG, 'foto.png', 'image/png', '.png'],
      [WEBP, 'foto.webp', 'image/webp', '.webp'],
    ];
    for (const [contenido, nombre, mime, extension] of casos) {
      const servicio = await crearServicioApi(cookie, { ...datosBase, nombre: `Servicio ${nombre}` });
      const respuesta = await subirImagen(cookie, servicio.id, contenido, nombre, mime);
      expect(respuesta.status).toBe(201);
      expect(respuesta.body.reemplazada).toBe(false);
      const url = respuesta.body.servicio.imagenUrl as string;
      expect(url.startsWith('/uploads/catalogo/servicio-')).toBe(true);
      expect(url.endsWith(extension)).toBe(true);

      const guardado = await prisma.servicio.findUniqueOrThrow({ where: { id: servicio.id } });
      expect(guardado.imagenUrl).toMatch(NOMBRE_GENERADO);
    }
  });

  it('sirve la imagen de forma pública y reemplaza eliminando el archivo anterior', async () => {
    const cookie = await sesionGestor();
    const servicio = await crearServicioApi(cookie);

    const primera = await subirImagen(cookie, servicio.id, PNG, 'original.png', 'image/png');
    const urlAnterior = primera.body.servicio.imagenUrl as string;

    const publica = await request(app).get(urlAnterior);
    expect(publica.status).toBe(200);
    expect(publica.headers['content-type']).toContain('image/png');
    expect(publica.headers['cross-origin-resource-policy']).toBe('cross-origin');

    const reemplazo = await subirImagen(cookie, servicio.id, JPG, 'nueva.jpg', 'image/jpeg');
    expect(reemplazo.status).toBe(200);
    expect(reemplazo.body.reemplazada).toBe(true);
    expect(reemplazo.body.servicio.imagenUrl).not.toBe(urlAnterior);

    expect((await request(app).get(urlAnterior)).status).toBe(404);
    const guardado = await prisma.servicio.findUniqueOrThrow({ where: { id: servicio.id } });
    expect(await imagenesGuardadas()).toEqual([guardado.imagenUrl]);
  });

  it('elimina la imagen y su archivo; repetir la operación no falla', async () => {
    const cookie = await sesionGestor();
    const servicio = await crearServicioApi(cookie);
    await subirImagen(cookie, servicio.id, PNG, 'foto.png', 'image/png');

    const respuesta = await request(app).delete(`/api/servicios/${servicio.id}/imagen`).set('Cookie', cookie);
    expect(respuesta.status).toBe(200);
    expect(respuesta.body.imagenUrl).toBeNull();
    expect(await imagenesGuardadas()).toEqual([]);

    const otraVez = await request(app).delete(`/api/servicios/${servicio.id}/imagen`).set('Cookie', cookie);
    expect(otraVez.status).toBe(200);
  });

  it('rechaza tipos no permitidos y contenidos falsos con 415', async () => {
    const cookie = await sesionGestor();
    const servicio = await crearServicioApi(cookie);

    const casos: Array<[Buffer, string, string]> = [
      [Buffer.from('%PDF-1.4 documento'), 'documento.pdf', 'application/pdf'],
      [PNG, 'imagen.gif', 'image/gif'],
      [PNG, 'imagen.png', 'image/jpeg'], // MIME declarado distinto a la extensión
      [Buffer.from('no soy una imagen'), 'falsa.png', 'image/png'],
      [JPG, 'disfrazada.webp', 'image/webp'],
    ];
    for (const [contenido, nombre, mime] of casos) {
      const respuesta = await subirImagen(cookie, servicio.id, contenido, nombre, mime);
      expect(respuesta.status, nombre).toBe(415);
      expect(respuesta.body.codigo).toBe('TIPO_ARCHIVO_NO_PERMITIDO');
    }
    expect(await imagenesGuardadas()).toEqual([]);
  });

  it('rechaza con 413 una imagen de más de 2 MB', async () => {
    const cookie = await sesionGestor();
    const servicio = await crearServicioApi(cookie);
    const grande = Buffer.concat([PNG, Buffer.alloc(TAMANO_MAXIMO_IMAGEN_CATALOGO + 1 - PNG.length)]);

    const respuesta = await subirImagen(cookie, servicio.id, grande, 'grande.png', 'image/png');
    expect(respuesta.status).toBe(413);
    expect(respuesta.body.codigo).toBe('ARCHIVO_DEMASIADO_GRANDE');
    expect(respuesta.body.mensaje).toContain('2 MB');
    expect(await imagenesGuardadas()).toEqual([]);
  });

  it('responde 400 sin archivo o con otro campo, y 404 si el servicio no existe', async () => {
    const cookie = await sesionGestor();
    const servicio = await crearServicioApi(cookie);

    const sinArchivo = await request(app).post(`/api/servicios/${servicio.id}/imagen`).set('Cookie', cookie);
    expect(sinArchivo.status).toBe(400);
    expect(sinArchivo.body.codigo).toBe('VALIDACION');

    const otroCampo = await request(app)
      .post(`/api/servicios/${servicio.id}/imagen`)
      .set('Cookie', cookie)
      .attach('archivo', PNG, { filename: 'foto.png', contentType: 'image/png' });
    expect(otroCampo.status).toBe(400);
    expect(otroCampo.body.mensaje).toBe('Envía el archivo en el campo "imagen"');

    const inexistente = await subirImagen(cookie, 999999, PNG, 'foto.png', 'image/png');
    expect(inexistente.status).toBe(404);
    expect(await imagenesGuardadas()).toEqual([]);
  });
});

describe('Archivos estáticos', () => {
  it('no expone la carpeta privada de consentimientos', async () => {
    await mkdir(CARPETA_CONSENTIMIENTOS, { recursive: true });
    const nombre = 'prueba-privada.pdf';
    await writeFile(join(CARPETA_CONSENTIMIENTOS, nombre), '%PDF-1.4 privado');
    try {
      for (const ruta of [
        `/uploads/privado/consentimientos/${nombre}`,
        `/uploads/../privado/consentimientos/${nombre}`,
        `/uploads/%2e%2e/privado/consentimientos/${nombre}`,
      ]) {
        const respuesta = await request(app).get(ruta);
        expect(respuesta.status, ruta).toBe(404);
      }
    } finally {
      await rm(join(CARPETA_CONSENTIMIENTOS, nombre), { force: true });
    }
  });
});
