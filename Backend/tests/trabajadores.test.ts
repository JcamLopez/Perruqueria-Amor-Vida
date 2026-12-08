import bcrypt from 'bcrypt';
import request from 'supertest';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { almacenCitasPublicas } from '../src/middlewares/rate-limit.middleware.js';
import { diaSemanaDe } from '../src/utils/agenda.js';
import { crearRol, crearSesionConPermisos, crearUsuario, iniciarSesion, limpiarBaseDeDatos } from './helpers/fixtures.js';

// Lunes 14 de diciembre de 2026, 08:00 en Bogotá (UTC-5).
const LUNES = '2026-12-14';
const MARTES = '2026-12-15';
const AHORA = new Date('2026-12-14T13:00:00Z');

const JORNADA = { horaInicio: '08:00', horaFin: '17:00', almuerzoInicio: '12:00', almuerzoFin: '13:00' };

let servicios: { bano: number; unas: number };
let rolPeluquero: number;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(AHORA);
  await limpiarBaseDeDatos();
  await almacenCitasPublicas.resetAll();
  const bano = await prisma.servicio.create({ data: { nombre: 'Baño', precio: '30000', duracionMinutos: 60 } });
  const unas = await prisma.servicio.create({ data: { nombre: 'Corte de uñas', precio: '15000', duracionMinutos: 30 } });
  servicios = { bano: bano.id, unas: unas.id };
  const permiso = await prisma.permiso.create({
    data: { clave: 'citas.gestionar', modulo: 'Pruebas', descripcion: 'Permiso de prueba' },
  });
  rolPeluquero = (await crearRol({ nombre: 'Peluquero', permisoIds: [permiso.id] })).id;
});

afterEach(() => {
  vi.useRealTimers();
});

afterAll(async () => {
  await prisma.$disconnect();
});

// Trabajador directo en BD, con la misma jornada de lunes a viernes.
async function crearTrabajador(nombrePublico: string, correo: string, cambios: { atiendeCitas?: boolean; activo?: boolean } = {}) {
  const usuario = await crearUsuario({ rolId: rolPeluquero, correo, nombreCompleto: `${nombrePublico} Pérez`, activo: cambios.activo });
  return prisma.perfilTrabajador.create({
    data: {
      usuarioId: usuario.id,
      documento: String(Math.floor(10_000_000 + Math.random() * 89_999_999)),
      telefono: '3001234567',
      nombrePublico,
      especialidad: 'Estilista canina',
      atiendeCitas: cambios.atiendeCitas ?? true,
      horarios: { create: [1, 2, 3, 4, 5].map((diaSemana) => ({ diaSemana, ...JORNADA })) },
    },
  });
}

const sesionAdmin = () => crearSesionConPermisos(app, ['usuarios.gestionar', 'citas.gestionar'], 'admin@prueba.test');

const solicitud = (cambios: Record<string, unknown> = {}) => ({
  nombreCliente: 'Laura Gómez',
  telefono: '3001234567',
  nombreMascota: 'Lulú',
  especie: 'PERRO',
  tamano: 'PEQUENO',
  servicioIds: [servicios.bano],
  fechaSolicitada: MARTES,
  ...cambios,
});

const solicitar = (cambios: Record<string, unknown> = {}) =>
  request(app).post('/api/publico/citas').send(solicitud(cambios));

describe('días de la semana', () => {
  it('identifica el día (1 = lunes)', () => {
    expect(diaSemanaDe(LUNES)).toBe(1);
    expect(diaSemanaDe('2026-12-20')).toBe(7);
  });
});

describe('gestión de trabajadores', () => {
  const nuevo = (cambios: Record<string, unknown> = {}) => ({
    nombreCompleto: 'Camila Restrepo',
    correo: 'camila@prueba.test',
    password: 'Clave-Camila-1',
    rolId: rolPeluquero,
    documento: '1.020.304.050',
    telefono: '310 456 7890',
    nombrePublico: 'Camila',
    especialidad: 'Razas pequeñas y gatos',
    horarios: [{ diaSemana: 1, ...JORNADA }],
    ...cambios,
  });

  it('crea la cuenta con contraseña cifrada, perfil y horario; el trabajador inicia sesión', async () => {
    const cookie = await sesionAdmin();
    const respuesta = await request(app).post('/api/trabajadores').set('Cookie', cookie).send(nuevo());
    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({
      nombrePublico: 'Camila',
      documento: '1020304050',
      telefono: '3104567890',
      usuario: { correo: 'camila@prueba.test', activo: true, rol: { nombre: 'Peluquero' } },
      horarios: [{ diaSemana: 1, ...JORNADA }],
    });
    expect(JSON.stringify(respuesta.body)).not.toMatch(/password|Clave-Camila/i);
    const usuario = await prisma.usuario.findUniqueOrThrow({ where: { correo: 'camila@prueba.test' } });
    expect(usuario.passwordHash).not.toBe('Clave-Camila-1');
    expect(await bcrypt.compare('Clave-Camila-1', usuario.passwordHash)).toBe(true);
    await expect(iniciarSesion(app, 'camila@prueba.test', 'Clave-Camila-1')).resolves.toBeTruthy();
  });

  it('rechaza correo o documento repetidos y horarios incoherentes', async () => {
    const cookie = await sesionAdmin();
    await request(app).post('/api/trabajadores').set('Cookie', cookie).send(nuevo());
    const correo = await request(app).post('/api/trabajadores').set('Cookie', cookie).send(nuevo({ documento: '99887766' }));
    expect(correo.status).toBe(400);
    expect(correo.body.detalles[0].campo).toBe('correo');
    const documento = await request(app).post('/api/trabajadores').set('Cookie', cookie).send(nuevo({ correo: 'otra@prueba.test' }));
    expect(documento.body.detalles[0].campo).toBe('documento');
    const horario = await request(app)
      .post('/api/trabajadores')
      .set('Cookie', cookie)
      .send(nuevo({ correo: 'x@prueba.test', documento: '11223344', horarios: [{ diaSemana: 1, horaInicio: '17:00', horaFin: '08:00' }] }));
    expect(horario.status).toBe(400);
  });

  it('convierte en trabajador a un usuario existente sin duplicar la cuenta', async () => {
    const cookie = await sesionAdmin();
    const usuario = await crearUsuario({ rolId: rolPeluquero, correo: 'ya@prueba.test' });
    const respuesta = await request(app)
      .post('/api/trabajadores/vincular')
      .set('Cookie', cookie)
      .send({ usuarioId: usuario.id, documento: '55667788', telefono: '3001112233', nombrePublico: 'Ya' });
    expect(respuesta.status).toBe(201);
    expect(respuesta.body.usuario.id).toBe(usuario.id);
    expect(await prisma.usuario.count({ where: { correo: 'ya@prueba.test' } })).toBe(1);
  });

  it('exige usuarios.gestionar', async () => {
    expect((await request(app).get('/api/trabajadores')).status).toBe(401);
    const sinPermiso = await crearSesionConPermisos(app, ['citas.gestionar'], 'recepcion@prueba.test');
    expect((await request(app).get('/api/trabajadores').set('Cookie', sinPermiso)).status).toBe(403);
    expect((await request(app).post('/api/trabajadores').set('Cookie', sinPermiso).send(nuevo())).status).toBe(403);
  });

  it('desactivar la cuenta lo saca de la agenda e impide su login', async () => {
    const cookie = await sesionAdmin();
    const creado = await request(app).post('/api/trabajadores').set('Cookie', cookie).send(nuevo());
    await request(app).patch(`/api/trabajadores/${creado.body.id}/estado`).set('Cookie', cookie).send({ activo: false });
    expect((await request(app).get('/api/publico/trabajadores')).body).toEqual([]);
    await expect(iniciarSesion(app, 'camila@prueba.test', 'Clave-Camila-1')).rejects.toThrow();
  });
});

describe('agenda pública', () => {
  it('privacidad: el listado público solo trae el perfil visible', async () => {
    await crearTrabajador('Camila', 'camila@prueba.test');
    await crearTrabajador('Oculto', 'oculto@prueba.test', { atiendeCitas: false });
    const respuesta = await request(app).get('/api/publico/trabajadores');
    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toHaveLength(1);
    expect(Object.keys(respuesta.body[0]).sort()).toEqual([
      'cerradoHoy',
      'descripcion',
      'diasAtencion',
      'especialidad',
      'fotoUrl',
      'id',
      'nombrePublico',
    ]);
    expect(JSON.stringify(respuesta.body)).not.toMatch(/3001234567|@prueba|Pérez|Peluquero/);
  });

  it('privacidad: de cada horario solo salen los días de la semana', async () => {
    await crearTrabajador('Camila', 'camila@prueba.test');
    const respuesta = await request(app).get('/api/publico/trabajadores');
    expect(respuesta.body[0].diasAtencion).toEqual([1, 2, 3, 4, 5]);
    expect(JSON.stringify(respuesta.body)).not.toMatch(/\d{2}:\d{2}/);
  });

  it('con "cualquiera" asigna a quien trabaje ese día y tenga menos citas, sin topes', async () => {
    const camila = await crearTrabajador('Camila', 'camila@prueba.test');
    const andres = await crearTrabajador('Andrés', 'andres@prueba.test');

    expect((await solicitar({ trabajadorId: camila.id })).body).toMatchObject({
      trabajador: { nombrePublico: 'Camila' },
    });
    expect((await solicitar()).body.trabajador).toEqual({ nombrePublico: 'Andrés' });
    // El mismo día con el mismo profesional se puede pedir varias veces.
    expect((await solicitar({ trabajadorId: camila.id })).status).toBe(201);
    expect((await solicitar()).body.trabajador).toEqual({ nombrePublico: 'Andrés' });

    const citas = await prisma.cita.findMany({ orderBy: { id: 'asc' } });
    expect(citas.map((cita) => cita.trabajadorId)).toEqual([camila.id, andres.id, camila.id, andres.id]);
  });

  it('las citas canceladas no cuentan para repartir', async () => {
    const camila = await crearTrabajador('Camila', 'camila@prueba.test');
    await crearTrabajador('Andrés', 'andres@prueba.test');
    await solicitar({ trabajadorId: camila.id });
    await prisma.cita.updateMany({ data: { estado: 'CANCELADA' } });
    expect((await solicitar()).body.trabajador).toEqual({ nombrePublico: 'Camila' });
  });

  it('rechaza un día que no atiende', async () => {
    const camila = await crearTrabajador('Camila', 'camila@prueba.test');
    const domingo = await solicitar({ fechaSolicitada: '2026-12-20', trabajadorId: camila.id });
    expect(domingo.status).toBe(400);
    expect(domingo.body.detalles[0].campo).toBe('trabajadorId');
    expect((await solicitar({ fechaSolicitada: '2026-12-20' })).body.detalles[0].campo).toBe('fechaSolicitada');
    expect(await prisma.cita.count()).toBe(0);
  });

  it('sin equipo configurado queda sin asignar', async () => {
    const respuesta = await solicitar();
    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({ trabajador: null });
  });
});

describe('cierre del día', () => {
  const miDia = (cookie: string, cerrado: boolean) =>
    request(app).patch('/api/citas/mi-dia').set('Cookie', cookie).send({ cerrado });
  const publicos = async () =>
    (await request(app).get('/api/publico/trabajadores')).body.map((t: { nombrePublico: string; cerradoHoy: boolean }) => [
      t.nombrePublico,
      t.cerradoHoy,
    ]);

  it('solo bloquea solicitudes nuevas para hoy y deja intactas las recibidas', async () => {
    const camila = await crearTrabajador('Camila', 'camila@prueba.test');
    const andres = await crearTrabajador('Andrés', 'andres@prueba.test');
    await solicitar({ fechaSolicitada: LUNES, trabajadorId: camila.id });
    const cookie = await iniciarSesion(app, 'camila@prueba.test');
    await almacenCitasPublicas.resetAll();

    expect((await miDia(cookie, true)).body).toEqual({ cerradoHoy: true });
    expect(await publicos()).toEqual([
      ['Andrés', false],
      ['Camila', true],
    ]);
    const elegido = await solicitar({ fechaSolicitada: LUNES, trabajadorId: camila.id });
    expect(elegido.status).toBe(400);
    expect(elegido.body.detalles[0].campo).toBe('trabajadorId');
    // "Cualquiera" va para quien sigue abierto; otros días no cambian.
    expect((await solicitar({ fechaSolicitada: LUNES })).body.trabajador).toEqual({ nombrePublico: 'Andrés' });
    expect((await solicitar({ trabajadorId: camila.id })).status).toBe(201);
    const previa = await prisma.cita.findFirstOrThrow({ orderBy: { id: 'asc' } });
    expect(previa).toMatchObject({ estado: 'PENDIENTE', trabajadorId: camila.id });

    // Todo el equipo cerrado: se rechaza en lugar de dejarla sin asignar.
    await prisma.perfilTrabajador.update({ where: { id: andres.id }, data: { fechaCerrada: new Date(`${LUNES}T00:00:00Z`) } });
    const total = await prisma.cita.count();
    expect((await solicitar({ fechaSolicitada: LUNES })).status).toBe(400);
    expect(await prisma.cita.count()).toBe(total);

    await miDia(cookie, false);
    expect((await solicitar({ fechaSolicitada: LUNES, trabajadorId: camila.id })).status).toBe(201);
  });

  it('el cierre de ayer no afecta hoy', async () => {
    const camila = await crearTrabajador('Camila', 'camila@prueba.test');
    await prisma.perfilTrabajador.update({ where: { id: camila.id }, data: { fechaCerrada: new Date('2026-12-13T00:00:00Z') } });
    expect(await publicos()).toEqual([['Camila', false]]);
  });

  it('exige sesión, permiso y perfil de trabajador', async () => {
    expect((await request(app).patch('/api/citas/mi-dia').send({ cerrado: true })).status).toBe(401);
    const sinPerfil = await crearSesionConPermisos(app, ['citas.gestionar'], 'recepcion@prueba.test');
    expect((await miDia(sinPerfil, true)).status).toBe(404);
    const sinPermiso = await crearSesionConPermisos(app, ['ordenes.gestionar'], 'sin@prueba.test');
    expect((await miDia(sinPermiso, true)).status).toBe(403);
  });
});

describe('citas en el panel', () => {
  it('filtra "mis citas" y por profesional, y confirma sin hora', async () => {
    const camila = await crearTrabajador('Camila', 'camila@prueba.test');
    const andres = await crearTrabajador('Andrés', 'andres@prueba.test');
    const deCamila = await solicitar({ trabajadorId: camila.id });
    await solicitar({ trabajadorId: andres.id, nombreMascota: 'Rocky' });

    const cookie = await iniciarSesion(app, 'camila@prueba.test');
    const mias = await request(app).get('/api/citas').query({ mias: 'true' }).set('Cookie', cookie);
    expect(mias.body.datos.map((cita: { codigo: string }) => cita.codigo)).toEqual([deCamila.body.codigo]);
    const deAndres = await request(app).get('/api/citas').query({ trabajadorId: andres.id }).set('Cookie', cookie);
    expect(deAndres.body.total).toBe(1);

    const lista = await request(app).get('/api/citas/trabajadores').set('Cookie', cookie);
    expect(lista.body.map((t: { nombrePublico: string }) => t.nombrePublico).sort()).toEqual(['Andrés', 'Camila']);

    const confirmada = await request(app)
      .patch(`/api/citas/${mias.body.datos[0].id}`)
      .set('Cookie', cookie)
      .send({ accion: 'CONFIRMAR' });
    expect(confirmada.body).toMatchObject({ estado: 'CONFIRMADA', horaConfirmada: null });
  });
});
