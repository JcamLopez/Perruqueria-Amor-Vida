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

function sesionMascotas() {
  return crearSesionConPermisos(app, ['mascotas.gestionar'], 'mascotas@prueba.test');
}

async function crearPropietario(documento = '1020304050', nombreCompleto = 'Laura Gómez', activo = true) {
  return prisma.propietario.create({
    data: { documento, nombreCompleto, telefono: '3001234567', direccion: 'Calle 10 # 4-21', activo },
  });
}

// Fecha AAAA-MM-DD desplazada n meses respecto a hoy (UTC).
function fechaHaceMeses(meses: number): string {
  const fecha = new Date();
  fecha.setUTCDate(1);
  fecha.setUTCMonth(fecha.getUTCMonth() - meses);
  return fecha.toISOString().slice(0, 10);
}

describe('Creación de mascotas', () => {
  it('crea una mascota con valores por defecto (DOCIL, no brava) y datos del propietario', async () => {
    const cookie = await sesionMascotas();
    const propietario = await crearPropietario();

    const respuesta = await request(app)
      .post('/api/mascotas')
      .set('Cookie', cookie)
      .send({ nombre: ' Max ', propietarioId: propietario.id, especie: 'PERRO', raza: 'Criollo' });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({
      nombre: 'Max',
      especie: 'PERRO',
      raza: 'Criollo',
      temperamento: 'DOCIL',
      esBravo: false,
      activo: true,
      fechaNacimiento: null,
      edad: null,
      consentimiento: { tieneConsentimiento: false, fechaCarga: null, tipo: null },
      propietario: { id: propietario.id, documento: '1020304050', nombreCompleto: 'Laura Gómez' },
    });
    expect(respuesta.body.propietario).not.toHaveProperty('correo');
  });

  it('sincroniza es_bravo con el temperamento al crear y al editar', async () => {
    const cookie = await sesionMascotas();
    const propietario = await crearPropietario();

    const brava = await request(app)
      .post('/api/mascotas')
      .set('Cookie', cookie)
      .send({ nombre: 'Rocky', propietarioId: propietario.id, especie: 'PERRO', temperamento: 'BRAVO' });
    expect(brava.status).toBe(201);
    expect(brava.body).toMatchObject({ temperamento: 'BRAVO', esBravo: true });

    const docil = await request(app)
      .patch(`/api/mascotas/${brava.body.id}`)
      .set('Cookie', cookie)
      .send({ temperamento: 'DOCIL' });
    expect(docil.body).toMatchObject({ temperamento: 'DOCIL', esBravo: false });

    const nerviosa = await request(app)
      .patch(`/api/mascotas/${brava.body.id}`)
      .set('Cookie', cookie)
      .send({ temperamento: 'NERVIOSO' });
    expect(nerviosa.body).toMatchObject({ temperamento: 'NERVIOSO', esBravo: false });

    const otraVezBrava = await request(app)
      .patch(`/api/mascotas/${brava.body.id}`)
      .set('Cookie', cookie)
      .send({ temperamento: 'BRAVO' });
    expect(otraVezBrava.body.esBravo).toBe(true);

    const guardada = await prisma.mascota.findUniqueOrThrow({ where: { id: brava.body.id } });
    expect(guardada.esBravo).toBe(true);
  });

  it('rechaza esBravo enviado por el cliente (se calcula en el servidor)', async () => {
    const cookie = await sesionMascotas();
    const propietario = await crearPropietario();

    const respuesta = await request(app)
      .post('/api/mascotas')
      .set('Cookie', cookie)
      .send({ nombre: 'Max', propietarioId: propietario.id, especie: 'PERRO', temperamento: 'DOCIL', esBravo: true });
    expect(respuesta.status).toBe(400);
    expect(JSON.stringify(respuesta.body.detalles)).toContain('Campo no permitido: esBravo');
  });

  it('valida que el propietario exista y esté activo', async () => {
    const cookie = await sesionMascotas();
    const inactivo = await crearPropietario('999999', 'Inactivo', false);

    const inexistente = await request(app)
      .post('/api/mascotas')
      .set('Cookie', cookie)
      .send({ nombre: 'Max', propietarioId: 999999, especie: 'PERRO' });
    expect(inexistente.status).toBe(400);
    expect(inexistente.body.detalles).toEqual([
      { campo: 'propietarioId', mensaje: 'El propietario seleccionado no existe' },
    ]);

    const desactivado = await request(app)
      .post('/api/mascotas')
      .set('Cookie', cookie)
      .send({ nombre: 'Max', propietarioId: inactivo.id, especie: 'PERRO' });
    expect(desactivado.status).toBe(400);
    expect(desactivado.body.detalles[0].mensaje).toBe('El propietario seleccionado está desactivado');

    expect(await prisma.mascota.count()).toBe(0);
  });

  it('valida especie, temperamento y campos obligatorios', async () => {
    const cookie = await sesionMascotas();
    const respuesta = await request(app)
      .post('/api/mascotas')
      .set('Cookie', cookie)
      .send({ nombre: '', especie: 'LORO', temperamento: 'FELIZ' });
    expect(respuesta.status).toBe(400);
    const campos = (respuesta.body.detalles as Array<{ campo: string }>).map((d) => d.campo);
    expect(campos).toEqual(expect.arrayContaining(['nombre', 'propietarioId', 'especie', 'temperamento']));
  });
});

describe('Edad de la mascota', () => {
  it('calcula la edad desde la fecha de nacimiento', async () => {
    const cookie = await sesionMascotas();
    const propietario = await crearPropietario();

    const respuesta = await request(app)
      .post('/api/mascotas')
      .set('Cookie', cookie)
      .send({ nombre: 'Michi', propietarioId: propietario.id, especie: 'GATO', fechaNacimiento: fechaHaceMeses(26) });
    expect(respuesta.status).toBe(201);
    expect(respuesta.body.fechaNacimiento).toBe(fechaHaceMeses(26));
    expect(respuesta.body.edad).toEqual({ anios: 2, meses: 2 });
  });

  it('rechaza fecha futura, fecha inexistente y enviar fecha y edad manual a la vez', async () => {
    const cookie = await sesionMascotas();
    const propietario = await crearPropietario();
    const base = { nombre: 'Michi', propietarioId: propietario.id, especie: 'GATO' };

    const futura = await request(app)
      .post('/api/mascotas')
      .set('Cookie', cookie)
      .send({ ...base, fechaNacimiento: fechaHaceMeses(-2) });
    expect(futura.status).toBe(400);
    expect(JSON.stringify(futura.body.detalles)).toContain('no puede ser futura');

    const inexistente = await request(app)
      .post('/api/mascotas')
      .set('Cookie', cookie)
      .send({ ...base, fechaNacimiento: '2023-02-30' });
    expect(inexistente.status).toBe(400);

    const ambas = await request(app)
      .post('/api/mascotas')
      .set('Cookie', cookie)
      .send({ ...base, fechaNacimiento: fechaHaceMeses(12), edadManual: 'Aprox. 1 año' });
    expect(ambas.status).toBe(400);
    expect(JSON.stringify(ambas.body.detalles)).toContain('no ambas');
  });

  it('al registrar la edad de una forma se limpia la otra', async () => {
    const cookie = await sesionMascotas();
    const propietario = await crearPropietario();
    const creada = await request(app)
      .post('/api/mascotas')
      .set('Cookie', cookie)
      .send({ nombre: 'Toby', propietarioId: propietario.id, especie: 'PERRO', edadManual: 'Aprox. 3 años' });
    expect(creada.body.edadManual).toBe('Aprox. 3 años');

    const conFecha = await request(app)
      .patch(`/api/mascotas/${creada.body.id}`)
      .set('Cookie', cookie)
      .send({ fechaNacimiento: fechaHaceMeses(40) });
    expect(conFecha.body).toMatchObject({ edadManual: null, fechaNacimiento: fechaHaceMeses(40) });

    const manual = await request(app)
      .patch(`/api/mascotas/${creada.body.id}`)
      .set('Cookie', cookie)
      .send({ edadManual: 'Cachorro' });
    expect(manual.body).toMatchObject({ edadManual: 'Cachorro', fechaNacimiento: null, edad: null });
  });
});

describe('Edición, estado y detalle de mascotas', () => {
  it('cambia de propietario solo hacia uno activo', async () => {
    const cookie = await sesionMascotas();
    const original = await crearPropietario('111111');
    const nuevo = await crearPropietario('222222', 'Nuevo Dueño');
    const inactivo = await crearPropietario('333333', 'Inactivo', false);
    const mascota = await prisma.mascota.create({
      data: { propietarioId: original.id, nombre: 'Max', especie: 'PERRO' },
    });

    const haciaInactivo = await request(app)
      .patch(`/api/mascotas/${mascota.id}`)
      .set('Cookie', cookie)
      .send({ propietarioId: inactivo.id });
    expect(haciaInactivo.status).toBe(400);

    const haciaNuevo = await request(app)
      .patch(`/api/mascotas/${mascota.id}`)
      .set('Cookie', cookie)
      .send({ propietarioId: nuevo.id });
    expect(haciaNuevo.status).toBe(200);
    expect(haciaNuevo.body.propietario.nombreCompleto).toBe('Nuevo Dueño');
  });

  it('desactiva con borrado lógico y no reactiva si el propietario está inactivo', async () => {
    const cookie = await sesionMascotas();
    const propietario = await crearPropietario();
    const mascota = await prisma.mascota.create({
      data: { propietarioId: propietario.id, nombre: 'Max', especie: 'PERRO' },
    });

    const desactivar = await request(app)
      .patch(`/api/mascotas/${mascota.id}/estado`)
      .set('Cookie', cookie)
      .send({ activo: false });
    expect(desactivar.status).toBe(200);
    expect(desactivar.body.activo).toBe(false);
    expect(await prisma.mascota.count()).toBe(1);

    await prisma.propietario.update({ where: { id: propietario.id }, data: { activo: false } });
    const reactivar = await request(app)
      .patch(`/api/mascotas/${mascota.id}/estado`)
      .set('Cookie', cookie)
      .send({ activo: true });
    expect(reactivar.status).toBe(409);
    expect(reactivar.body.codigo).toBe('REGLA_NEGOCIO');

    await prisma.propietario.update({ where: { id: propietario.id }, data: { activo: true } });
    const reactivarOk = await request(app)
      .patch(`/api/mascotas/${mascota.id}/estado`)
      .set('Cookie', cookie)
      .send({ activo: true });
    expect(reactivarOk.status).toBe(200);
    expect(reactivarOk.body.activo).toBe(true);
  });

  it('responde 404 para una mascota inexistente', async () => {
    const cookie = await sesionMascotas();
    const respuesta = await request(app).get('/api/mascotas/999999').set('Cookie', cookie);
    expect(respuesta.status).toBe(404);
  });
});

describe('Listado y búsqueda de mascotas', () => {
  async function sembrar() {
    const laura = await crearPropietario('1020304050', 'Laura Gómez');
    const pedro = await crearPropietario('77700011', 'Pedro Martínez');
    await prisma.mascota.createMany({
      data: [
        { propietarioId: laura.id, nombre: 'Max', especie: 'PERRO', temperamento: 'BRAVO', esBravo: true },
        { propietarioId: laura.id, nombre: 'Michi', especie: 'GATO' },
        { propietarioId: pedro.id, nombre: 'Rocky', especie: 'PERRO', temperamento: 'NERVIOSO' },
        { propietarioId: pedro.id, nombre: 'Maximiliano', especie: 'PERRO', activo: false },
      ],
    });
    return { laura, pedro };
  }

  it('busca por nombre de mascota, por documento y por nombre del propietario', async () => {
    const cookie = await sesionMascotas();
    await sembrar();

    const porNombre = await request(app).get('/api/mascotas').query({ q: 'max' }).set('Cookie', cookie);
    expect(porNombre.body.datos.map((m: { nombre: string }) => m.nombre)).toEqual(['Max', 'Maximiliano']);

    const porDocumento = await request(app).get('/api/mascotas').query({ q: '1.020.304' }).set('Cookie', cookie);
    expect(porDocumento.body.total).toBe(2);

    const porPropietario = await request(app).get('/api/mascotas').query({ q: 'martinez' }).set('Cookie', cookie);
    expect(porPropietario.body.datos.map((m: { nombre: string }) => m.nombre)).toEqual(['Maximiliano', 'Rocky']);
  });

  it('filtra por propietario, especie, esBravo y activo', async () => {
    const cookie = await sesionMascotas();
    const { pedro } = await sembrar();

    const bravas = await request(app).get('/api/mascotas').query({ esBravo: 'true' }).set('Cookie', cookie);
    expect(bravas.body.total).toBe(1);
    expect(bravas.body.datos[0]).toMatchObject({ nombre: 'Max', esBravo: true });

    const gatos = await request(app).get('/api/mascotas').query({ especie: 'GATO' }).set('Cookie', cookie);
    expect(gatos.body.datos.map((m: { nombre: string }) => m.nombre)).toEqual(['Michi']);

    const dePedroActivas = await request(app)
      .get('/api/mascotas')
      .query({ propietarioId: String(pedro.id), activo: 'true' })
      .set('Cookie', cookie);
    expect(dePedroActivas.body.datos.map((m: { nombre: string }) => m.nombre)).toEqual(['Rocky']);

    const paginado = await request(app).get('/api/mascotas').query({ porPagina: '3' }).set('Cookie', cookie);
    expect(paginado.body).toMatchObject({ total: 4, pagina: 1, porPagina: 3 });
    expect(paginado.body.datos).toHaveLength(3);

    const filtroInvalido = await request(app).get('/api/mascotas').query({ esBravo: 'quizas' }).set('Cookie', cookie);
    expect(filtroInvalido.status).toBe(400);
  });
});

describe('Permisos de mascotas', () => {
  it('responde 401 sin sesión', async () => {
    const respuestas = await Promise.all([
      request(app).get('/api/mascotas'),
      request(app).post('/api/mascotas').send({}),
      request(app).get('/api/mascotas/1'),
      request(app).patch('/api/mascotas/1').send({ nombre: 'X' }),
    ]);
    for (const respuesta of respuestas) {
      expect(respuesta.status).toBe(401);
    }
  });

  it('responde 403 a un rol que solo gestiona propietarios', async () => {
    const cookie = await crearSesionConPermisos(app, ['propietarios.gestionar'], 'recepcion@prueba.test');
    const respuestas = await Promise.all([
      request(app).get('/api/mascotas').set('Cookie', cookie),
      request(app).post('/api/mascotas').set('Cookie', cookie).send({}),
    ]);
    for (const respuesta of respuestas) {
      expect(respuesta.status).toBe(403);
    }
  });
});
