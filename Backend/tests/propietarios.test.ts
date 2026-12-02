import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { crearSesionConPermisos, limpiarBaseDeDatos } from './helpers/fixtures.js';

beforeEach(async () => {
  await limpiarBaseDeDatos();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const datosBase = {
  documento: '1020304050',
  nombreCompleto: 'Laura Gómez Pérez',
  telefono: '300 123 4567',
};

function sesionPropietarios() {
  return crearSesionConPermisos(app, ['propietarios.gestionar'], 'propietarios@prueba.test');
}

async function crearPropietarioApi(cookie: string, datos: Record<string, unknown> = datosBase) {
  const respuesta = await request(app).post('/api/propietarios').set('Cookie', cookie).send(datos);
  expect(respuesta.status).toBe(201);
  return respuesta.body as { id: number; documento: string };
}

describe('Creación y edición de propietarios', () => {
  it('crea un propietario normalizando el documento (sin espacios ni puntos, en mayúsculas)', async () => {
    const cookie = await sesionPropietarios();

    const respuesta = await request(app)
      .post('/api/propietarios')
      .set('Cookie', cookie)
      .send({ ...datosBase, documento: ' 1.020 304.050 ', correo: 'Laura@Correo.TEST', direccion: '' });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({
      documento: '1020304050',
      nombreCompleto: 'Laura Gómez Pérez',
      correo: 'laura@correo.test',
      direccion: null,
      activo: true,
    });

    const pasaporte = await request(app)
      .post('/api/propietarios')
      .set('Cookie', cookie)
      .send({ ...datosBase, documento: 'ab-12345' });
    expect(pasaporte.status).toBe(201);
    expect(pasaporte.body.documento).toBe('AB-12345');
  });

  it('responde 409 si el documento ya existe, aunque difiera en espacios, puntos o mayúsculas', async () => {
    const cookie = await sesionPropietarios();
    await crearPropietarioApi(cookie, { ...datosBase, documento: 'CE-998877' });

    for (const documento of ['CE-998877', ' ce-998 877 ', 'ce-998.877']) {
      const respuesta = await request(app)
        .post('/api/propietarios')
        .set('Cookie', cookie)
        .send({ ...datosBase, documento });
      expect(respuesta.status).toBe(409);
      expect(respuesta.body.codigo).toBe('DOCUMENTO_DUPLICADO');
      expect(respuesta.body.mensaje).toContain('CE-998877');
    }

    expect(await prisma.propietario.count()).toBe(1);
  });

  it('responde 409 al editar el documento hacia uno que ya usa otro propietario', async () => {
    const cookie = await sesionPropietarios();
    await crearPropietarioApi(cookie, { ...datosBase, documento: '111111' });
    const segundo = await crearPropietarioApi(cookie, { ...datosBase, documento: '222222' });

    const respuesta = await request(app)
      .patch(`/api/propietarios/${segundo.id}`)
      .set('Cookie', cookie)
      .send({ documento: '111.111' });
    expect(respuesta.status).toBe(409);
    expect(respuesta.body.codigo).toBe('DOCUMENTO_DUPLICADO');

    // Reenviar su propio documento no es un conflicto.
    const mismo = await request(app)
      .patch(`/api/propietarios/${segundo.id}`)
      .set('Cookie', cookie)
      .send({ documento: '222 222', telefono: '3109998877' });
    expect(mismo.status).toBe(200);
    expect(mismo.body.telefono).toBe('3109998877');
  });

  it('valida los campos con mensajes en español', async () => {
    const cookie = await sesionPropietarios();

    const respuesta = await request(app)
      .post('/api/propietarios')
      .set('Cookie', cookie)
      .send({ documento: '12', nombreCompleto: 'A', telefono: 'abc', correo: 'no-es-correo' });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.codigo).toBe('VALIDACION');
    const campos = (respuesta.body.detalles as Array<{ campo: string; mensaje: string }>).map((d) => d.campo);
    expect(campos).toEqual(expect.arrayContaining(['documento', 'nombreCompleto', 'telefono', 'correo']));
    expect(JSON.stringify(respuesta.body.detalles)).toContain('El correo no es válido');
  });

  it('rechaza campos no permitidos y una edición vacía', async () => {
    const cookie = await sesionPropietarios();
    const propietario = await crearPropietarioApi(cookie);

    const extra = await request(app)
      .post('/api/propietarios')
      .set('Cookie', cookie)
      .send({ ...datosBase, documento: '5555555', activo: false });
    expect(extra.status).toBe(400);
    expect(JSON.stringify(extra.body.detalles)).toContain('Campo no permitido: activo');

    const vacia = await request(app).patch(`/api/propietarios/${propietario.id}`).set('Cookie', cookie).send({});
    expect(vacia.status).toBe(400);
  });

  it('permite limpiar campos opcionales enviando null', async () => {
    const cookie = await sesionPropietarios();
    const propietario = await crearPropietarioApi(cookie, { ...datosBase, correo: 'a@b.test', direccion: 'Calle 1' });

    const respuesta = await request(app)
      .patch(`/api/propietarios/${propietario.id}`)
      .set('Cookie', cookie)
      .send({ correo: null, direccion: null });
    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toMatchObject({ correo: null, direccion: null });
  });
});

describe('Listado, búsqueda y detalle de propietarios', () => {
  async function sembrar(cookie: string) {
    await crearPropietarioApi(cookie, { ...datosBase, documento: '1001', nombreCompleto: 'Andrés Rojas' });
    await crearPropietarioApi(cookie, { ...datosBase, documento: '2002', nombreCompleto: 'Beatriz Muñoz' });
    const inactivo = await crearPropietarioApi(cookie, {
      ...datosBase,
      documento: '3003100',
      nombreCompleto: 'Carlos Rojas',
    });
    await request(app)
      .patch(`/api/propietarios/${inactivo.id}/estado`)
      .set('Cookie', cookie)
      .send({ activo: false });
  }

  it('busca por documento parcial (normalizado) y por nombre sin distinguir mayúsculas', async () => {
    const cookie = await sesionPropietarios();
    await sembrar(cookie);

    const porNombre = await request(app).get('/api/propietarios').query({ q: 'rojas' }).set('Cookie', cookie);
    expect(porNombre.status).toBe(200);
    expect(porNombre.body.total).toBe(2);
    expect(porNombre.body.datos.map((p: { nombreCompleto: string }) => p.nombreCompleto)).toEqual([
      'Andrés Rojas',
      'Carlos Rojas',
    ]);

    const porDocumento = await request(app).get('/api/propietarios').query({ q: '3.003' }).set('Cookie', cookie);
    expect(porDocumento.body.total).toBe(1);
    expect(porDocumento.body.datos[0].documento).toBe('3003100');
  });

  it('filtra por activo y pagina con { datos, total, pagina, porPagina }', async () => {
    const cookie = await sesionPropietarios();
    await sembrar(cookie);

    const activos = await request(app).get('/api/propietarios').query({ activo: 'true' }).set('Cookie', cookie);
    expect(activos.body.total).toBe(2);
    expect(activos.body.datos.every((p: { activo: boolean }) => p.activo)).toBe(true);

    const inactivos = await request(app).get('/api/propietarios').query({ activo: 'false' }).set('Cookie', cookie);
    expect(inactivos.body.total).toBe(1);

    const pagina2 = await request(app)
      .get('/api/propietarios')
      .query({ pagina: '2', porPagina: '2' })
      .set('Cookie', cookie);
    expect(pagina2.body).toMatchObject({ total: 3, pagina: 2, porPagina: 2 });
    expect(pagina2.body.datos).toHaveLength(1);

    const invalida = await request(app).get('/api/propietarios').query({ porPagina: '500' }).set('Cookie', cookie);
    expect(invalida.status).toBe(400);
  });

  it('obtiene el detalle con sus mascotas y responde 404 si no existe', async () => {
    const cookie = await sesionPropietarios();
    const propietario = await crearPropietarioApi(cookie);
    await prisma.mascota.create({
      data: { propietarioId: propietario.id, nombre: 'Luna', especie: 'GATO' },
    });

    const detalle = await request(app).get(`/api/propietarios/${propietario.id}`).set('Cookie', cookie);
    expect(detalle.status).toBe(200);
    expect(detalle.body.mascotas).toHaveLength(1);
    expect(detalle.body.mascotas[0]).toMatchObject({ nombre: 'Luna', especie: 'GATO', esBravo: false });
    expect(JSON.stringify(detalle.body)).not.toContain('consentimientoRuta');

    const listado = await request(app).get('/api/propietarios').set('Cookie', cookie);
    expect(listado.body.datos[0].totalMascotasActivas).toBe(1);

    const inexistente = await request(app).get('/api/propietarios/999999').set('Cookie', cookie);
    expect(inexistente.status).toBe(404);
  });

  it('desactiva y reactiva con borrado lógico (el registro se conserva)', async () => {
    const cookie = await sesionPropietarios();
    const propietario = await crearPropietarioApi(cookie);

    const desactivar = await request(app)
      .patch(`/api/propietarios/${propietario.id}/estado`)
      .set('Cookie', cookie)
      .send({ activo: false });
    expect(desactivar.status).toBe(200);
    expect(desactivar.body.activo).toBe(false);
    expect((await prisma.propietario.findUniqueOrThrow({ where: { id: propietario.id } })).activo).toBe(false);

    const reactivar = await request(app)
      .patch(`/api/propietarios/${propietario.id}/estado`)
      .set('Cookie', cookie)
      .send({ activo: true });
    expect(reactivar.body.activo).toBe(true);

    const borrar = await request(app).delete(`/api/propietarios/${propietario.id}`).set('Cookie', cookie);
    expect(borrar.status).toBe(404);
    expect(await prisma.propietario.count()).toBe(1);
  });
});

describe('Permisos de propietarios', () => {
  it('responde 401 sin sesión', async () => {
    const respuestas = await Promise.all([
      request(app).get('/api/propietarios'),
      request(app).post('/api/propietarios').send(datosBase),
      request(app).get('/api/propietarios/1'),
      request(app).patch('/api/propietarios/1/estado').send({ activo: false }),
    ]);
    for (const respuesta of respuestas) {
      expect(respuesta.status).toBe(401);
    }
  });

  it('responde 403 a un rol sin permisos de propietarios ni mascotas', async () => {
    const cookie = await crearSesionConPermisos(app, ['catalogo.ver'], 'caja@prueba.test');
    const listado = await request(app).get('/api/propietarios').set('Cookie', cookie);
    expect(listado.status).toBe(403);
    expect(listado.body.codigo).toBe('SIN_PERMISO');
  });

  it('con solo mascotas.gestionar permite listar (selector) pero no ver detalle, crear, editar ni cambiar estado', async () => {
    const admin = await sesionPropietarios();
    const propietario = await crearPropietarioApi(admin);
    const cookie = await crearSesionConPermisos(app, ['mascotas.gestionar'], 'peluquero@prueba.test');

    const listado = await request(app).get('/api/propietarios').query({ q: 'laura' }).set('Cookie', cookie);
    expect(listado.status).toBe(200);
    expect(listado.body.total).toBe(1);

    const prohibidas = await Promise.all([
      request(app).get(`/api/propietarios/${propietario.id}`).set('Cookie', cookie),
      request(app).post('/api/propietarios').set('Cookie', cookie).send({ ...datosBase, documento: '777777' }),
      request(app).patch(`/api/propietarios/${propietario.id}`).set('Cookie', cookie).send({ telefono: '3000000000' }),
      request(app).patch(`/api/propietarios/${propietario.id}/estado`).set('Cookie', cookie).send({ activo: false }),
    ]);
    for (const respuesta of prohibidas) {
      expect(respuesta.status).toBe(403);
    }
  });
});
