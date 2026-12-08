import request from 'supertest';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { almacenCitasPublicas, CITAS_POR_VENTANA } from '../src/middlewares/rate-limit.middleware.js';
import { diaDeNegocio } from '../src/utils/promociones.js';
import { crearSesionConPermisos, limpiarBaseDeDatos } from './helpers/fixtures.js';

const enDias = (dias: number) => diaDeNegocio(new Date(Date.now() + dias * 86_400_000));

let ids: { bano: number; unas: number; oculto: number; paquete: number };

beforeEach(async () => {
  await limpiarBaseDeDatos();
  await almacenCitasPublicas.resetAll();
  const bano = await prisma.servicio.create({ data: { nombre: 'Baño', precio: '30000' } });
  const unas = await prisma.servicio.create({ data: { nombre: 'Corte de uñas', precio: '15000' } });
  const oculto = await prisma.servicio.create({ data: { nombre: 'Interno', precio: '5000', visiblePublico: false } });
  const paquete = await prisma.paquete.create({
    data: {
      nombre: 'Spa',
      precio: '40000',
      servicios: { create: [{ servicioId: bano.id }, { servicioId: unas.id }] },
    },
  });
  // Promoción vigente sobre el baño: el estimado debe usar el precio con descuento.
  await prisma.promocion.create({
    data: { nombre: '20% baño', tipoDescuento: 'PORCENTAJE', valor: 20, aplicaA: 'SERVICIO', referenciaId: bano.id },
  });
  ids = { bano: bano.id, unas: unas.id, oculto: oculto.id, paquete: paquete.id };
});

afterEach(() => {
  vi.useRealTimers();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const solicitud = (cambios: Record<string, unknown> = {}) => ({
  nombreCliente: 'Laura Gómez',
  telefono: '300 123 4567',
  nombreMascota: 'Lulú',
  especie: 'PERRO',
  tamano: 'PEQUENO',
  servicioIds: [ids.bano, ids.unas],
  fechaSolicitada: enDias(1),
  ...cambios,
});

const solicitar = (cambios: Record<string, unknown> = {}) =>
  request(app).post('/api/publico/citas').send(solicitud(cambios));

const sesionCitas = (correo = 'recepcion@prueba.test', extra: string[] = []) =>
  crearSesionConPermisos(app, ['citas.gestionar', ...extra], correo);

async function crearCita(cambios: Record<string, unknown> = {}): Promise<number> {
  const respuesta = await solicitar(cambios);
  expect(respuesta.status).toBe(201);
  const cita = await prisma.cita.findUniqueOrThrow({ where: { codigo: respuesta.body.codigo as string } });
  return cita.id;
}

describe('solicitud pública', () => {
  it('crea la cita pendiente y responde solo su resumen, con el estimado promocional', async () => {
    const respuesta = await solicitar({ documentoCliente: '1.020.304.050', observaciones: 'Tiene nudos' });
    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toEqual({
      codigo: expect.stringMatching(/^CIT-[A-Z2-9]{6}$/),
      estado: 'PENDIENTE',
      fechaSolicitada: enDias(1),
      trabajador: null,
      nombreMascota: 'Lulú',
      servicios: ['Baño', 'Corte de uñas'],
      paquete: null,
      estimado: 24000 + 15000,
      duracionMinutos: null,
    });
    const guardada = await prisma.cita.findFirstOrThrow({ include: { servicios: true } });
    expect(guardada).toMatchObject({ telefono: '3001234567', documentoCliente: '1020304050', estado: 'PENDIENTE' });
    expect(guardada.servicios.map((s) => s.precio.toNumber())).toEqual([24000, 15000]);
  });

  it('acepta un paquete en lugar de servicios', async () => {
    const respuesta = await solicitar({ servicioIds: [], paqueteId: ids.paquete });
    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({ paquete: 'Spa', servicios: [], estimado: 40000 });
  });

  it.each([
    ['una fecha pasada', { fechaSolicitada: enDias(-1) }],
    ['más de 60 días adelante', { fechaSolicitada: enDias(61) }],
    ['sin servicios ni paquete', { servicioIds: [] }],
    ['servicios y paquete a la vez', { paqueteId: 1 }],
    ['un teléfono inválido', { telefono: '12345' }],
    ['un documento inválido', { documentoCliente: 'abc' }],
    ['una especie desconocida', { especie: 'CONEJO' }],
    ['campos no previstos', { propietarioId: 1 }],
    ['una franja, que ya no se usa', { franja: 'TARDE' }],
  ])('rechaza %s', async (_caso, cambios) => {
    expect((await solicitar(cambios)).status).toBe(400);
    expect(await prisma.cita.count()).toBe(0);
  });

  it('rechaza servicios no públicos o inexistentes', async () => {
    expect((await solicitar({ servicioIds: [ids.oculto] })).status).toBe(400);
    expect((await solicitar({ servicioIds: [99999] })).status).toBe(400);
    expect(await prisma.cita.count()).toBe(0);
  });

  it('para hoy respeta la hora límite de reservas configurada', async () => {
    // 14:00 en Bogotá (UTC-5).
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-10T19:00:00Z'));
    const hoy = '2026-12-10';
    // Sin hora límite se puede reservar para hoy a cualquier hora.
    expect((await solicitar({ fechaSolicitada: hoy })).status).toBe(201);

    const negocio = await prisma.configuracionNegocio.create({
      data: { nombreComercial: 'Amor y Vida', horaLimiteReservaHoy: '13:59' },
    });
    const tarde = await solicitar({ fechaSolicitada: hoy });
    expect(tarde.status).toBe(400);
    expect(tarde.body.detalles[0]).toMatchObject({ campo: 'fechaSolicitada' });
    expect(tarde.body.detalles[0].mensaje).toContain('13:59');
    // Los días siguientes no se ven afectados.
    expect((await solicitar({ fechaSolicitada: '2026-12-11' })).status).toBe(201);

    await prisma.configuracionNegocio.update({ where: { id: negocio.id }, data: { horaLimiteReservaHoy: '14:30' } });
    expect((await solicitar({ fechaSolicitada: hoy })).status).toBe(201);
  });

  it('el honeypot responde igual pero no guarda nada', async () => {
    const respuesta = await solicitar({ sitioWeb: 'http://spam.test' });
    expect(respuesta.status).toBe(201);
    expect(respuesta.body.estado).toBe('PENDIENTE');
    expect(await prisma.cita.count()).toBe(0);
  });

  it(`limita a ${CITAS_POR_VENTANA} solicitudes por IP (las inválidas también cuentan)`, async () => {
    await solicitar({ telefono: 'x' });
    for (let i = 1; i < CITAS_POR_VENTANA; i += 1) await solicitar();
    const bloqueada = await solicitar();
    expect(bloqueada.status).toBe(429);
    expect(await prisma.cita.count()).toBe(CITAS_POR_VENTANA - 1);
  });

  it('privacidad: no revela clientes registrados ni otras citas', async () => {
    await prisma.propietario.create({
      data: { documento: '1020304050', nombreCompleto: 'Laura Gómez', telefono: '3001234567', direccion: 'Calle 10' },
    });
    await crearCita({ nombreCliente: 'Otra persona' });
    const respuesta = await solicitar({ documentoCliente: '1020304050' });
    expect(Object.keys(respuesta.body).sort()).toEqual(
      [
        'codigo',
        'duracionMinutos',
        'estado',
        'estimado',
        'fechaSolicitada',
        'nombreMascota',
        'paquete',
        'servicios',
        'trabajador',
      ].sort(),
    );
    expect(JSON.stringify(respuesta.body)).not.toMatch(/Laura|3001234567|Otra persona|Calle/);
    // No existe un listado público de citas.
    expect((await request(app).get('/api/publico/citas')).status).toBe(404);
  });
});

describe('gestión en el panel', () => {
  it('exige sesión y el permiso citas.gestionar', async () => {
    expect((await request(app).get('/api/citas')).status).toBe(401);
    const sinPermiso = await crearSesionConPermisos(app, ['ordenes.gestionar'], 'sin@prueba.test');
    expect((await request(app).get('/api/citas').set('Cookie', sinPermiso)).status).toBe(403);
  });

  it('administrador y recepcionista (roles con el permiso) pueden listar y filtrar', async () => {
    await crearCita();
    await crearCita({ nombreMascota: 'Max', fechaSolicitada: enDias(3) });
    const admin = await sesionCitas('admin@prueba.test', ['configuracion.gestionar']);
    const recepcion = await sesionCitas();
    for (const cookie of [admin, recepcion]) {
      const todas = await request(app).get('/api/citas').set('Cookie', cookie);
      expect(todas.status).toBe(200);
      expect(todas.body.total).toBe(2);
    }
    const porMascota = await request(app).get('/api/citas').query({ busqueda: 'Max' }).set('Cookie', recepcion);
    expect(porMascota.body.datos.map((c: { nombreMascota: string }) => c.nombreMascota)).toEqual(['Max']);
    const porFecha = await request(app).get('/api/citas').query({ hasta: enDias(1) }).set('Cookie', recepcion);
    expect(porFecha.body.total).toBe(1);
    const resumen = await request(app).get('/api/citas/resumen').set('Cookie', recepcion);
    expect(resumen.body).toMatchObject({ pendientes: 2, proximas: 2, horaLimiteEntregaMascota: null });
  });

  it('aplica las transiciones válidas y registra quién gestionó', async () => {
    const cookie = await sesionCitas();
    const id = await crearCita();
    const accion = (cuerpo: Record<string, unknown>) =>
      request(app).patch(`/api/citas/${id}`).set('Cookie', cookie).send(cuerpo);

    expect((await accion({ accion: 'ATENDER' })).status).toBe(409);
    const confirmada = await accion({ accion: 'CONFIRMAR', notasInternas: 'Llamó' });
    expect(confirmada.body).toMatchObject({ estado: 'CONFIRMADA', notasInternas: 'Llamó' });
    expect(confirmada.body.gestionadoPor.nombreCompleto).toBeTruthy();

    // Reprogramar y reasignar ya no existen.
    expect((await accion({ accion: 'REPROGRAMAR', fechaSolicitada: enDias(4) })).status).toBe(400);
    expect((await accion({ accion: 'ASIGNAR', trabajadorId: null })).status).toBe(400);

    expect((await accion({ accion: 'ATENDER' })).body.estado).toBe('ATENDIDA');
    expect((await accion({ accion: 'CANCELAR' })).status).toBe(409);
    expect((await accion({ accion: 'NOTAS', notasInternas: 'Quedó feliz' })).body.notasInternas).toBe('Quedó feliz');
  });

  it('una cancelada es final', async () => {
    const cookie = await sesionCitas();
    const id = await crearCita();
    await request(app).patch(`/api/citas/${id}`).set('Cookie', cookie).send({ accion: 'CANCELAR' });
    const intento = await request(app).patch(`/api/citas/${id}`).set('Cookie', cookie).send({ accion: 'CONFIRMAR' });
    expect(intento.status).toBe(409);
  });
});

describe('horas límite del negocio', () => {
  it('se validan, se guardan o vacían, y la de entrega no sale en público', async () => {
    const admin = await sesionCitas('admin@prueba.test', ['configuracion.gestionar']);
    const guardar = (datos: Record<string, unknown>) =>
      request(app).put('/api/negocio').set('Cookie', admin).send({ nombreComercial: 'Amor y Vida', ...datos });

    expect((await guardar({ horaLimiteReservaHoy: '25:00' })).status).toBe(400);
    const guardada = await guardar({ horaLimiteReservaHoy: '15:00', horaLimiteEntregaMascota: '10:30' });
    expect(guardada.body).toMatchObject({ horaLimiteReservaHoy: '15:00', horaLimiteEntregaMascota: '10:30' });

    const publico = await request(app).get('/api/publico/catalogo');
    expect(publico.body.negocio.horaLimiteReservaHoy).toBe('15:00');
    expect(publico.body.negocio).not.toHaveProperty('horaLimiteEntregaMascota');
    const resumen = await request(app).get('/api/citas/resumen').set('Cookie', admin);
    expect(resumen.body.horaLimiteEntregaMascota).toBe('10:30');

    const vacia = await guardar({ horaLimiteReservaHoy: '', horaLimiteEntregaMascota: null });
    expect(vacia.body).toMatchObject({ horaLimiteReservaHoy: null, horaLimiteEntregaMascota: null });
  });
});

describe('orden de servicio desde la cita', () => {
  it('vincula la orden y marca la cita atendida; no se puede repetir', async () => {
    const cookie = await sesionCitas('recepcion@prueba.test', ['ordenes.gestionar']);
    const id = await crearCita();
    const propietario = await prisma.propietario.create({
      data: { documento: '1020304050', nombreCompleto: 'Laura Gómez', telefono: '3001234567', direccion: 'Calle 10' },
    });
    const mascota = await prisma.mascota.create({ data: { propietarioId: propietario.id, nombre: 'Lulú', especie: 'PERRO' } });
    const orden = (citaId: number) =>
      request(app)
        .post('/api/ordenes')
        .set('Cookie', cookie)
        .send({ mascotaId: mascota.id, citaId, items: [{ tipo: 'SERVICIO', id: ids.bano }] });

    const creada = await orden(id);
    expect(creada.status).toBe(201);
    const cita = await prisma.cita.findUniqueOrThrow({ where: { id } });
    expect(cita).toMatchObject({ estado: 'ATENDIDA', ordenServicioId: creada.body.id });

    // Segunda orden con la misma cita: se rechaza y no queda una orden huérfana.
    expect((await orden(id)).status).toBe(409);
    expect(await prisma.ordenServicio.count()).toBe(1);
  });
});
