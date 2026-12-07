import { Prisma, type AlcanceFidelizacion, type Periodicidad, type TipoItemVenta, type TipoMetaFidelizacion } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import {
  calcularAcumulado,
  calcularProgreso,
  estadoCampana,
  ventanaDelPeriodo,
  type CampanaEvaluable,
} from '../src/utils/fidelizacion.js';
import { diaAFecha, diaDeNegocio } from '../src/utils/promociones.js';
import { crearSesionConPermisos, limpiarBaseDeDatos } from './helpers/fixtures.js';

beforeEach(async () => {
  await limpiarBaseDeDatos();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const D = (valor: number | string) => new Prisma.Decimal(valor);
const dia = (dias: number) => diaDeNegocio(new Date(Date.now() + dias * 86_400_000));

function campanaPura(extra: Partial<CampanaEvaluable> = {}): CampanaEvaluable {
  return {
    tipoMeta: 'MONTO',
    valorMeta: D(50000),
    periodicidad: 'DIA',
    fechaInicio: null,
    fechaFin: null,
    alcance: 'TODO',
    activo: true,
    creadoEn: new Date('2026-01-01T12:00:00Z'),
    ...extra,
  };
}

describe('periodos en hora de Colombia', () => {
  const ventana = (periodicidad: Periodicidad, instante: string, extra: Partial<CampanaEvaluable> = {}) =>
    ventanaDelPeriodo(campanaPura({ periodicidad, ...extra }), new Date(instante));

  it('el día cambia a las 00:00 de Bogotá, no de UTC', () => {
    const antes = ventana('DIA', '2026-12-06T04:59:00Z');
    expect(antes.periodoClave).toBe('2026-12-05');
    expect(antes.desde.toISOString()).toBe('2026-12-05T05:00:00.000Z');
    expect(antes.hasta.toISOString()).toBe('2026-12-06T04:59:59.999Z');
    expect(ventana('DIA', '2026-12-06T05:00:00Z').periodoClave).toBe('2026-12-06');
  });

  it('la semana va de lunes a domingo y se identifica con su número ISO', () => {
    const domingo = ventana('SEMANA', '2026-12-06T18:00:00Z');
    expect(domingo.periodoClave).toBe('2026-W49');
    expect(domingo.desde.toISOString()).toBe('2026-11-30T05:00:00.000Z');
    expect(domingo.hasta.toISOString()).toBe('2026-12-07T04:59:59.999Z');
    expect(ventana('SEMANA', '2026-12-07T05:00:00Z').periodoClave).toBe('2026-W50');
    expect(ventana('SEMANA', '2027-01-01T18:00:00Z').periodoClave).toBe('2026-W53');
  });

  it('mes y año cubren el calendario completo', () => {
    const febrero = ventana('MES', '2028-02-15T18:00:00Z');
    expect(febrero.periodoClave).toBe('2028-02');
    expect(febrero.hasta.toISOString()).toBe('2028-03-01T04:59:59.999Z');
    const anio = ventana('ANIO', '2026-06-15T18:00:00Z');
    expect(anio.periodoClave).toBe('2026');
    expect(anio.desde.toISOString()).toBe('2026-01-01T05:00:00.000Z');
    expect(anio.hasta.toISOString()).toBe('2027-01-01T04:59:59.999Z');
  });

  it('el rango usa sus fechas; el histórico no tiene clave y parte de su inicio o creación', () => {
    const rango = ventana('RANGO', '2026-12-06T18:00:00Z', {
      fechaInicio: diaAFecha('2026-12-01'),
      fechaFin: diaAFecha('2026-12-10'),
    });
    expect(rango.periodoClave).toBe('RANGO');
    expect(rango.desde.toISOString()).toBe('2026-12-01T05:00:00.000Z');
    expect(rango.hasta.toISOString()).toBe('2026-12-11T04:59:59.999Z');

    expect(ventana('HISTORICO', '2026-12-06T18:00:00Z').desde.toISOString()).toBe('2026-01-01T12:00:00.000Z');
    const conInicio = ventana('HISTORICO', '2026-12-06T18:00:00Z', { fechaInicio: diaAFecha('2026-03-01') });
    expect(conInicio.periodoClave).toBeNull();
    expect(conInicio.desde.toISOString()).toBe('2026-03-01T05:00:00.000Z');
  });

  it('la vigencia de la campaña recorta el periodo', () => {
    const mes = ventana('MES', '2026-12-15T18:00:00Z', {
      fechaInicio: diaAFecha('2026-12-10'),
      fechaFin: diaAFecha('2026-12-20'),
    });
    expect(mes.desde.toISOString()).toBe('2026-12-10T05:00:00.000Z');
    expect(mes.hasta.toISOString()).toBe('2026-12-21T04:59:59.999Z');
  });

  it('calcula el estado de la campaña', () => {
    const ahora = new Date('2026-12-06T18:00:00Z');
    const e = (extra: Partial<CampanaEvaluable>) => estadoCampana(campanaPura(extra), ahora);
    expect(e({})).toBe('ACTIVA');
    expect(e({ activo: false })).toBe('PAUSADA');
    expect(e({ fechaInicio: diaAFecha('2026-12-07') })).toBe('PROGRAMADA');
    expect(e({ fechaFin: diaAFecha('2026-12-05') })).toBe('FINALIZADA');
    expect(e({ fechaFin: diaAFecha('2026-12-06') })).toBe('ACTIVA');
  });
});

describe('cálculo de acumulado y progreso', () => {
  const lineas = [
    { ventaId: 1, tipoItem: 'SERVICIO' as TipoItemVenta, subtotal: D(30000) },
    { ventaId: 1, tipoItem: 'PRODUCTO' as TipoItemVenta, subtotal: D(20000) },
    { ventaId: 2, tipoItem: 'PAQUETE' as TipoItemVenta, subtotal: D(35000) },
    { ventaId: 3, tipoItem: 'PRODUCTO' as TipoItemVenta, subtotal: D(8000) },
  ];
  const acumulado = (tipo: TipoMetaFidelizacion, alcance: AlcanceFidelizacion) =>
    calcularAcumulado(lineas, tipo, alcance).toNumber();

  it('suma el monto según el alcance', () => {
    expect(acumulado('MONTO', 'TODO')).toBe(93000);
    expect(acumulado('MONTO', 'SERVICIOS')).toBe(65000);
    expect(acumulado('MONTO', 'PRODUCTOS')).toBe(28000);
  });

  it('cuenta ventas distintas con líneas del alcance', () => {
    expect(acumulado('CANTIDAD_COMPRAS', 'TODO')).toBe(3);
    expect(acumulado('CANTIDAD_COMPRAS', 'SERVICIOS')).toBe(2);
    expect(acumulado('CANTIDAD_COMPRAS', 'PRODUCTOS')).toBe(2);
  });

  it('marca el estado y el faltante en periodos fijos', () => {
    const base = { periodicidad: 'MES' as const, periodoClave: '2026-12', valorMeta: D(50000) };
    expect(calcularProgreso({ ...base, acumulado: D(20000), redimidos: 0 })).toMatchObject({
      estado: 'EN_PROGRESO',
      faltante: 30000,
      porcentaje: 40,
    });
    expect(calcularProgreso({ ...base, acumulado: D(50000), redimidos: 0 })).toMatchObject({
      estado: 'META_ALCANZADA',
      faltante: 0,
      porcentaje: 100,
      periodoClave: '2026-12',
    });
    expect(calcularProgreso({ ...base, acumulado: D(90000), redimidos: 1 })).toMatchObject({ estado: 'REDIMIDO' });
  });

  it('el histórico gana un premio por cada meta completa', () => {
    const base = { periodicidad: 'HISTORICO' as const, periodoClave: null, valorMeta: D(10) };
    expect(calcularProgreso({ ...base, acumulado: D(25), redimidos: 0 })).toMatchObject({
      estado: 'META_ALCANZADA',
      premiosPendientes: 2,
      periodoClave: 'CICLO-1',
    });
    expect(calcularProgreso({ ...base, acumulado: D(25), redimidos: 2 })).toMatchObject({
      estado: 'EN_PROGRESO',
      acumulado: 5,
      faltante: 5,
      porcentaje: 50,
      periodoClave: 'CICLO-3',
    });
  });
});

describe('API de fidelización', () => {
  const sesionAdmin = () =>
    crearSesionConPermisos(app, ['fidelizacion.gestionar', 'fidelizacion.redimir'], 'admin@prueba.test');
  const sesionRecepcion = () => crearSesionConPermisos(app, ['fidelizacion.redimir'], 'recepcion@prueba.test');

  const datosCampana = (extra: Record<string, unknown> = {}) => ({
    titulo: 'Semana del shampoo gratis',
    descripcion: 'Supera $50.000 en compras esta semana y reclama un shampoo gratis',
    tipoMeta: 'MONTO',
    valorMeta: 50000,
    periodicidad: 'DIA',
    alcance: 'TODO',
    recompensaDescripcion: 'Un shampoo gratis',
    ...extra,
  });

  async function crearCampana(cookie: string, extra: Record<string, unknown> = {}) {
    const respuesta = await request(app).post('/api/fidelizacion/campanas').set('Cookie', cookie).send(datosCampana(extra));
    expect(respuesta.status, JSON.stringify(respuesta.body)).toBe(201);
    return respuesta.body as { id: number };
  }

  async function propietario(documento = '1020304050') {
    return prisma.propietario.create({ data: { documento, nombreCompleto: 'Laura Gómez', telefono: '3001234567' } });
  }

  async function vender(
    propietarioId: number | null,
    lineas: Array<{ tipo: TipoItemVenta; valor: number }>,
    fecha = new Date(),
  ) {
    const usuario = await prisma.usuario.findFirstOrThrow();
    const total = lineas.reduce((suma, linea) => suma + linea.valor, 0);
    return prisma.venta.create({
      data: {
        propietarioId,
        usuarioId: usuario.id,
        fechaVenta: fecha,
        subtotal: total,
        total,
        metodoPago: 'EFECTIVO',
        detalles: {
          create: lineas.map((linea) => ({
            tipoItem: linea.tipo,
            referenciaId: 1,
            descripcionHistorica: 'Ítem',
            cantidad: 1,
            precioUnitario: linea.valor,
            subtotal: linea.valor,
          })),
        },
      },
    });
  }

  const progreso = async (cookie: string, propietarioId: number, pendientes = false) =>
    request(app).get(`/api/fidelizacion/progreso/${propietarioId}${pendientes ? '?pendientes=true' : ''}`).set('Cookie', cookie);

  const redimir = (cookie: string, campanaId: number, propietarioId: number) =>
    request(app).post('/api/fidelizacion/redenciones').set('Cookie', cookie).send({ campanaId, propietarioId });

  it('separa permisos: gestionar para el CRUD, redimir para entregar', async () => {
    const admin = await sesionAdmin();
    const recepcion = await sesionRecepcion();
    const sinPermiso = await crearSesionConPermisos(app, ['ventas.registrar'], 'caja@prueba.test');
    const campana = await crearCampana(admin);

    expect((await request(app).get('/api/fidelizacion/campanas')).status).toBe(401);
    expect((await request(app).get('/api/fidelizacion/campanas').set('Cookie', sinPermiso)).status).toBe(403);
    expect((await request(app).get('/api/fidelizacion/campanas').set('Cookie', recepcion)).status).toBe(200);
    expect((await request(app).get(`/api/fidelizacion/campanas/${campana.id}`).set('Cookie', recepcion)).status).toBe(200);
    expect((await request(app).post('/api/fidelizacion/campanas').set('Cookie', recepcion).send(datosCampana())).status).toBe(403);
    expect((await request(app).put(`/api/fidelizacion/campanas/${campana.id}`).set('Cookie', recepcion).send(datosCampana())).status).toBe(403);
    expect((await request(app).patch(`/api/fidelizacion/campanas/${campana.id}/estado`).set('Cookie', recepcion).send({ activo: false })).status).toBe(403);
    expect((await request(app).delete(`/api/fidelizacion/campanas/${campana.id}`).set('Cookie', admin)).status).toBe(404);

    const soloGestion = await crearSesionConPermisos(app, ['fidelizacion.gestionar'], 'gestion@prueba.test');
    const cliente = await propietario();
    expect((await redimir(soloGestion, campana.id, cliente.id)).status).toBe(403);
  });

  it('crea, edita, pausa y filtra campañas', async () => {
    const cookie = await sesionAdmin();
    const campana = await crearCampana(cookie);
    expect(campana).toMatchObject({ estado: 'ACTIVA', valorMeta: 50000, visiblePublico: true, totalRedenciones: 0 });

    const editada = await request(app)
      .put(`/api/fidelizacion/campanas/${campana.id}`)
      .set('Cookie', cookie)
      .send({ ...datosCampana({ titulo: 'Premio del día', valorMeta: 60000 }), activo: true, visiblePublico: false });
    expect(editada.status, JSON.stringify(editada.body)).toBe(200);
    expect(editada.body).toMatchObject({ titulo: 'Premio del día', valorMeta: 60000, visiblePublico: false });

    await crearCampana(cookie, { titulo: 'Compras del mes', tipoMeta: 'CANTIDAD_COMPRAS', valorMeta: 5, periodicidad: 'MES', alcance: 'PRODUCTOS' });
    await crearCampana(cookie, { titulo: 'Rango pasado', periodicidad: 'RANGO', fechaInicio: dia(-10), fechaFin: dia(-5) });
    await crearCampana(cookie, { titulo: 'Rango futuro', periodicidad: 'RANGO', fechaInicio: dia(5), fechaFin: dia(10) });

    const titulos = async (consulta: string) => {
      const respuesta = await request(app).get(`/api/fidelizacion/campanas?${consulta}`).set('Cookie', cookie);
      expect(respuesta.status, JSON.stringify(respuesta.body)).toBe(200);
      return (respuesta.body.datos as Array<{ titulo: string }>).map((c) => c.titulo).sort();
    };
    expect(await titulos('estado=finalizada')).toEqual(['Rango pasado']);
    expect(await titulos('estado=programada')).toEqual(['Rango futuro']);
    expect(await titulos('estado=activa')).toEqual(['Compras del mes', 'Premio del día']);
    expect(await titulos('tipoMeta=CANTIDAD_COMPRAS')).toEqual(['Compras del mes']);
    expect(await titulos('periodicidad=RANGO')).toEqual(['Rango futuro', 'Rango pasado']);
    expect(await titulos('alcance=PRODUCTOS')).toEqual(['Compras del mes']);
    expect(await titulos('visiblePublico=false')).toEqual(['Premio del día']);
    expect(await titulos('busqueda=mes')).toEqual(['Compras del mes']);

    const pausada = await request(app).patch(`/api/fidelizacion/campanas/${campana.id}/estado`).set('Cookie', cookie).send({ activo: false });
    expect(pausada.body).toMatchObject({ activo: false, estado: 'PAUSADA' });
    expect(await titulos('estado=pausada')).toEqual(['Premio del día']);
    expect((await request(app).get('/api/fidelizacion/campanas/999999').set('Cookie', cookie)).status).toBe(404);
  });

  it('valida las combinaciones de meta y fechas', async () => {
    const cookie = await sesionAdmin();
    const casos: Array<Record<string, unknown>> = [
      { periodicidad: 'RANGO' },
      { periodicidad: 'RANGO', fechaInicio: '2026-12-10', fechaFin: '2026-12-01' },
      { periodicidad: 'HISTORICO', fechaFin: '2026-12-31' },
      { tipoMeta: 'CANTIDAD_COMPRAS', valorMeta: 2.5 },
      { valorMeta: 0 },
      { valorMeta: 100.555 },
      { titulo: 'ab' },
      { alcance: 'OTRO' },
      { premio: 'x' },
    ];
    for (const caso of casos) {
      const respuesta = await request(app).post('/api/fidelizacion/campanas').set('Cookie', cookie).send(datosCampana(caso));
      expect(respuesta.status, JSON.stringify(caso)).toBe(400);
    }
  });

  it('calcula por monto y alerta al alcanzar la meta; las ventas de mostrador no cuentan', async () => {
    const cookie = await sesionRecepcion();
    const admin = await sesionAdmin();
    const campana = await crearCampana(admin);
    const cliente = await propietario();

    await vender(cliente.id, [{ tipo: 'SERVICIO', valor: 30000 }]);
    await vender(null, [{ tipo: 'PRODUCTO', valor: 90000 }]);
    const parcial = await progreso(cookie, cliente.id);
    expect(parcial.body.campanas[0]).toMatchObject({
      estado: 'EN_PROGRESO',
      acumulado: 30000,
      meta: 50000,
      faltante: 20000,
      porcentaje: 60,
      campana: { id: campana.id, recompensa: 'Un shampoo gratis' },
    });
    expect((await progreso(cookie, cliente.id, true)).body.campanas).toEqual([]);

    await vender(cliente.id, [{ tipo: 'PRODUCTO', valor: 25000 }]);
    const alcanzada = await progreso(cookie, cliente.id, true);
    expect(alcanzada.body.campanas).toHaveLength(1);
    expect(alcanzada.body.campanas[0]).toMatchObject({ estado: 'META_ALCANZADA', acumulado: 55000, faltante: 0, porcentaje: 100 });
    expect((await progreso(cookie, 999999)).status).toBe(404);
  });

  it('calcula por cantidad de compras y respeta el alcance', async () => {
    const cookie = await sesionRecepcion();
    const admin = await sesionAdmin();
    await crearCampana(admin, { titulo: 'Visitas', tipoMeta: 'CANTIDAD_COMPRAS', valorMeta: 2, alcance: 'SERVICIOS' });
    await crearCampana(admin, { titulo: 'Productos', alcance: 'PRODUCTOS', valorMeta: 10000 });
    const cliente = await propietario();

    await vender(cliente.id, [{ tipo: 'SERVICIO', valor: 30000 }, { tipo: 'PRODUCTO', valor: 12000 }]);
    await vender(cliente.id, [{ tipo: 'PRODUCTO', valor: 5000 }]);
    const campanas = (await progreso(cookie, cliente.id)).body.campanas as Array<{ campana: { titulo: string }; acumulado: number; estado: string }>;
    const por = (titulo: string) => campanas.find((c) => c.campana.titulo === titulo);
    expect(por('Visitas')).toMatchObject({ acumulado: 1, estado: 'EN_PROGRESO' });
    expect(por('Productos')).toMatchObject({ acumulado: 17000, estado: 'META_ALCANZADA' });

    await vender(cliente.id, [{ tipo: 'PAQUETE', valor: 35000 }]);
    const despues = (await progreso(cookie, cliente.id)).body.campanas as typeof campanas;
    expect(despues.find((c) => c.campana.titulo === 'Visitas')).toMatchObject({ acumulado: 2, estado: 'META_ALCANZADA' });
  });

  it('solo cuenta las compras del periodo vigente', async () => {
    const cookie = await sesionRecepcion();
    const admin = await sesionAdmin();
    await crearCampana(admin, { titulo: 'Del día' });
    await crearCampana(admin, { titulo: 'Rango', periodicidad: 'RANGO', fechaInicio: dia(-3), fechaFin: dia(1) });
    const historica = await crearCampana(admin, { titulo: 'Histórica', periodicidad: 'HISTORICO', valorMeta: 40000 });
    const cliente = await propietario();
    // Hace 36 horas: cuenta en el rango, no en el día y, al ser anterior a su creación, tampoco en el histórico.
    await vender(cliente.id, [{ tipo: 'SERVICIO', valor: 60000 }], new Date(Date.now() - 86_400_000 * 1.5));
    await prisma.campanaFidelizacion.update({ where: { id: historica.id }, data: { creadoEn: new Date(Date.now() - 86_400_000) } });
    await vender(cliente.id, [{ tipo: 'SERVICIO', valor: 45000 }]);

    const { campanas } = (await progreso(cookie, cliente.id)).body as { campanas: Array<{ campana: { titulo: string }; acumulado: number }> };
    const acumulado = (titulo: string) => campanas.find((c) => c.campana.titulo === titulo)?.acumulado;
    expect(acumulado('Del día')).toBe(45000);
    expect(acumulado('Rango')).toBe(105000);
    expect(acumulado('Histórica')).toBe(45000);
  });

  it('no evalúa campañas pausadas, finalizadas ni programadas', async () => {
    const cookie = await sesionRecepcion();
    const admin = await sesionAdmin();
    const pausada = await crearCampana(admin, { titulo: 'Pausada' });
    await crearCampana(admin, { titulo: 'Finalizada', periodicidad: 'RANGO', fechaInicio: dia(-9), fechaFin: dia(-2) });
    await crearCampana(admin, { titulo: 'Programada', periodicidad: 'RANGO', fechaInicio: dia(2), fechaFin: dia(9) });
    await request(app).patch(`/api/fidelizacion/campanas/${pausada.id}/estado`).set('Cookie', admin).send({ activo: false });
    const cliente = await propietario();
    await vender(cliente.id, [{ tipo: 'SERVICIO', valor: 90000 }]);
    expect((await progreso(cookie, cliente.id)).body.campanas).toEqual([]);
    expect((await redimir(cookie, pausada.id, cliente.id)).status).toBe(409);
  });

  it('registra la redención y bloquea la doble entrega o la entrega sin meta', async () => {
    const cookie = await sesionRecepcion();
    const admin = await sesionAdmin();
    const campana = await crearCampana(admin);
    const cliente = await propietario();

    const sinMeta = await redimir(cookie, campana.id, cliente.id);
    expect(sinMeta.status).toBe(409);
    expect(sinMeta.body.codigo).toBe('META_NO_ALCANZADA');

    await vender(cliente.id, [{ tipo: 'SERVICIO', valor: 70000 }]);
    const entregada = await redimir(cookie, campana.id, cliente.id);
    expect(entregada.status, JSON.stringify(entregada.body)).toBe(201);
    expect(entregada.body).toMatchObject({
      periodoClave: dia(0),
      campana: { id: campana.id, recompensa: 'Un shampoo gratis' },
      propietario: { documento: '1020304050' },
      entregadoPor: { nombreCompleto: 'Usuario de Prueba' },
    });

    const repetida = await redimir(cookie, campana.id, cliente.id);
    expect(repetida.status).toBe(409);
    expect(repetida.body.codigo).toBe('PREMIO_YA_REDIMIDO');
    expect((await progreso(cookie, cliente.id)).body.campanas[0].estado).toBe('REDIMIDO');
    expect((await progreso(cookie, cliente.id, true)).body.campanas).toEqual([]);
    expect(await prisma.redencionFidelizacion.count()).toBe(1);

    const [a, b] = await Promise.all([
      redimir(cookie, campana.id, (await propietario('555')).id),
      redimir(cookie, 999999, cliente.id),
    ]);
    expect([a.status, b.status]).toEqual([409, 404]);
  });

  it('dos entregas simultáneas del mismo premio solo registran una', async () => {
    const cookie = await sesionRecepcion();
    const admin = await sesionAdmin();
    const campana = await crearCampana(admin);
    const cliente = await propietario();
    await vender(cliente.id, [{ tipo: 'SERVICIO', valor: 70000 }]);
    const respuestas = await Promise.all([redimir(cookie, campana.id, cliente.id), redimir(cookie, campana.id, cliente.id)]);
    expect(respuestas.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await prisma.redencionFidelizacion.count()).toBe(1);
  });

  it('en el histórico cada ciclo se entrega por separado', async () => {
    const cookie = await sesionRecepcion();
    const admin = await sesionAdmin();
    const campana = await crearCampana(admin, { periodicidad: 'HISTORICO', tipoMeta: 'CANTIDAD_COMPRAS', valorMeta: 2 });
    const cliente = await propietario();
    for (let i = 0; i < 5; i += 1) await vender(cliente.id, [{ tipo: 'PRODUCTO', valor: 1000 }]);

    expect((await progreso(cookie, cliente.id)).body.campanas[0]).toMatchObject({ estado: 'META_ALCANZADA', premiosPendientes: 2, periodoClave: 'CICLO-1' });
    expect((await redimir(cookie, campana.id, cliente.id)).body.periodoClave).toBe('CICLO-1');
    expect((await redimir(cookie, campana.id, cliente.id)).body.periodoClave).toBe('CICLO-2');
    const tercera = await redimir(cookie, campana.id, cliente.id);
    expect(tercera.status).toBe(409);
    expect(tercera.body.codigo).toBe('META_NO_ALCANZADA');
    expect((await progreso(cookie, cliente.id)).body.campanas[0]).toMatchObject({ estado: 'EN_PROGRESO', acumulado: 1, faltante: 1, periodoClave: 'CICLO-3' });
  });

  it('protege la meta de una campaña con premios entregados', async () => {
    const admin = await sesionAdmin();
    const campana = await crearCampana(admin);
    const cliente = await propietario();
    await vender(cliente.id, [{ tipo: 'SERVICIO', valor: 70000 }]);
    await redimir(admin, campana.id, cliente.id);

    const editar = (extra: Record<string, unknown>) =>
      request(app)
        .put(`/api/fidelizacion/campanas/${campana.id}`)
        .set('Cookie', admin)
        .send({ ...datosCampana(extra), activo: true, visiblePublico: true });
    const bloqueada = await editar({ valorMeta: 10000 });
    expect(bloqueada.status).toBe(409);
    expect(bloqueada.body.mensaje).toContain('el valor de la meta');
    expect((await editar({ alcance: 'PRODUCTOS' })).status).toBe(409);
    expect((await editar({ titulo: 'Nuevo título', recompensaDescripcion: 'Dos shampoo' })).status).toBe(200);
    const detalle = await request(app).get(`/api/fidelizacion/campanas/${campana.id}`).set('Cookie', admin);
    expect(detalle.body).toMatchObject({ titulo: 'Nuevo título', totalRedenciones: 1 });
  });

  it('lista las redenciones con filtros y busca clientes', async () => {
    const admin = await sesionAdmin();
    const recepcion = await sesionRecepcion();
    const uno = await crearCampana(admin, { titulo: 'Uno' });
    const dos = await crearCampana(admin, { titulo: 'Dos' });
    const laura = await propietario();
    const pedro = await prisma.propietario.create({ data: { documento: '99887766', nombreCompleto: 'Pedro Ruiz', telefono: '300' } });
    for (const cliente of [laura, pedro]) await vender(cliente.id, [{ tipo: 'SERVICIO', valor: 70000 }]);
    await redimir(recepcion, uno.id, laura.id);
    await redimir(recepcion, uno.id, pedro.id);
    await redimir(recepcion, dos.id, laura.id);

    const total = async (consulta: string) =>
      (await request(app).get(`/api/fidelizacion/redenciones?${consulta}`).set('Cookie', recepcion)).body.total as number;
    expect(await total('')).toBe(3);
    expect(await total(`campanaId=${uno.id}`)).toBe(2);
    expect(await total(`propietarioId=${laura.id}`)).toBe(2);
    expect(await total(`desde=${dia(0)}&hasta=${dia(0)}`)).toBe(3);
    expect(await total(`desde=${dia(1)}`)).toBe(0);
    expect((await request(app).get('/api/fidelizacion/redenciones?desde=2026-12-10&hasta=2026-12-01').set('Cookie', recepcion)).status).toBe(400);

    const busqueda = await request(app).get('/api/fidelizacion/propietarios?busqueda=1.020').set('Cookie', recepcion);
    expect(busqueda.body).toMatchObject([{ id: laura.id, documento: '1020304050' }]);
    expect((await request(app).get('/api/fidelizacion/propietarios?busqueda=pedro').set('Cookie', recepcion)).body).toHaveLength(1);
  });
});
