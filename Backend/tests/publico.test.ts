import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { almacenConsultaPublica, CONSULTAS_POR_VENTANA } from '../src/middlewares/rate-limit.middleware.js';
import { normalizarWhatsapp } from '../src/utils/negocio.js';
import { diaAFecha, diaDeNegocio } from '../src/utils/promociones.js';
import { crearSesionConPermisos, limpiarBaseDeDatos } from './helpers/fixtures.js';

beforeEach(async () => {
  await limpiarBaseDeDatos();
  await almacenConsultaPublica.resetAll();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const enDias = (dias: number) => diaAFecha(diaDeNegocio(new Date(Date.now() + dias * 86_400_000)));
const catalogo = async () => (await request(app).get('/api/publico/catalogo')).body;
const consultar = (cuerpo: object) => request(app).post('/api/publico/fidelizacion/consultar').send(cuerpo);
const nombres = (lista: Array<{ nombre: string }>) => lista.map((item) => item.nombre);

const NEGOCIO = {
  nombreComercial: 'Amor y Vida',
  descripcionSeo: 'Peluquería canina y felina',
  direccion: 'Calle 1 # 2-3',
  ciudad: 'Medellín',
  barrio: 'Centro',
  telefono: '604 123 4567',
  whatsapp: '300 123 4567',
  horarios: 'Lunes a sábado de 9 a 6',
  urlGoogleMaps: 'https://maps.app.goo.gl/abc123',
};

describe('datos del negocio', () => {
  const sesionAdmin = () => crearSesionConPermisos(app, ['configuracion.gestionar'], 'admin@prueba.test');

  it('exige sesión y el permiso configuracion.gestionar', async () => {
    expect((await request(app).get('/api/negocio')).status).toBe(401);
    expect((await request(app).put('/api/negocio').send(NEGOCIO)).status).toBe(401);
    const recepcion = await crearSesionConPermisos(app, ['ventas.registrar'], 'recepcion@prueba.test');
    expect((await request(app).get('/api/negocio').set('Cookie', recepcion)).status).toBe(403);
    expect((await request(app).put('/api/negocio').set('Cookie', recepcion).send(NEGOCIO)).status).toBe(403);
  });

  it('guarda, normaliza el WhatsApp y actualiza siempre el mismo registro', async () => {
    const admin = await sesionAdmin();
    expect((await request(app).get('/api/negocio').set('Cookie', admin)).body.nombreComercial).toBe(
      'Perruquería Amor y Vida',
    );
    const primero = await request(app).put('/api/negocio').set('Cookie', admin).send(NEGOCIO);
    expect(primero.status).toBe(200);
    expect(primero.body.whatsapp).toBe('573001234567');

    const segundo = await request(app)
      .put('/api/negocio')
      .set('Cookie', admin)
      .send({ ...NEGOCIO, direccion: '', whatsapp: null });
    expect(segundo.body).toMatchObject({ direccion: null, whatsapp: null });
    expect(await prisma.configuracionNegocio.count()).toBe(1);
    expect((await catalogo()).negocio.nombreComercial).toBe('Amor y Vida');
  });

  it.each([
    ['nombreComercial', { nombreComercial: '' }],
    ['whatsapp', { whatsapp: '12345' }],
    ['telefono', { telefono: 'llámame' }],
    ['urlGoogleMaps', { urlGoogleMaps: 'javascript:alert(1)' }],
    ['urlGoogleMaps', { urlGoogleMaps: 'http://inseguro.com' }],
    ['horarios', { horarios: 'x'.repeat(256) }],
  ])('rechaza %s inválido', async (campo, cambio) => {
    const admin = await sesionAdmin();
    const { status, body } = await request(app).put('/api/negocio').set('Cookie', admin).send({ ...NEGOCIO, ...cambio });
    expect(status).toBe(400);
    expect((body.detalles as Array<{ campo: string }>).map((d) => d.campo)).toContain(campo);
  });

  it('guarda las redes sociales (vacío = null) y las publica en el catálogo', async () => {
    const admin = await sesionAdmin();
    const redes = {
      instagramUrl: 'https://www.instagram.com/amoryvida',
      facebookUrl: 'https://m.facebook.com/amoryvida',
      tiktokUrl: 'https://www.tiktok.com/@amoryvida',
    };
    const guardado = await request(app).put('/api/negocio').set('Cookie', admin).send({ ...NEGOCIO, ...redes });
    expect(guardado.status).toBe(200);
    expect(guardado.body).toMatchObject(redes);
    expect((await request(app).get('/api/negocio').set('Cookie', admin)).body).toMatchObject(redes);
    expect((await catalogo()).negocio).toMatchObject(redes);

    const vacio = await request(app)
      .put('/api/negocio')
      .set('Cookie', admin)
      .send({ ...NEGOCIO, instagramUrl: '', facebookUrl: null });
    expect(vacio.body).toMatchObject({ instagramUrl: null, facebookUrl: null, tiktokUrl: null });
  });

  it.each([
    ['instagramUrl', 'http://instagram.com/amoryvida'],
    ['instagramUrl', 'https://facebook.com/amoryvida'],
    ['instagramUrl', 'https://instagram.com.malicioso.co/amoryvida'],
    ['facebookUrl', 'javascript:alert(1)'],
    ['facebookUrl', 'https://falsofacebook.com/x'],
    ['tiktokUrl', 'https://usuario:clave@tiktok.com/@x'],
    ['tiktokUrl', 'tiktok.com/@amoryvida'],
  ])('rechaza la red social %s = %s', async (campo, valor) => {
    const admin = await sesionAdmin();
    const { status, body } = await request(app)
      .put('/api/negocio')
      .set('Cookie', admin)
      .send({ ...NEGOCIO, [campo]: valor });
    expect(status).toBe(400);
    expect((body.detalles as Array<{ campo: string }>).map((d) => d.campo)).toContain(campo);
  });

  it('normaliza números de WhatsApp', () => {
    expect(normalizarWhatsapp('+57 (300) 123-4567')).toBe('573001234567');
    expect(normalizarWhatsapp('3001234567')).toBe('573001234567');
    expect(normalizarWhatsapp('6041234567')).toBeNull();
    expect(normalizarWhatsapp('abc')).toBeNull();
  });
});

describe('catálogo público', () => {
  async function sembrar() {
    const servicio = (nombre: string, extra: object = {}) =>
      prisma.servicio.create({ data: { nombre, precio: 30000, ...extra } });
    const bano = await servicio('Baño');
    await servicio('Oculto', { visiblePublico: false });
    const inactivo = await servicio('Inactivo', { activo: false });
    const interno = await servicio('Solo en paquete', { visiblePublico: false });

    const paquete = (nombre: string, ids: number[], extra: object = {}) =>
      prisma.paquete.create({
        data: { nombre, precio: 50000, servicios: { create: ids.map((servicioId) => ({ servicioId })) }, ...extra },
      });
    await paquete('Spa', [bano.id, interno.id]);
    await paquete('Con servicio inactivo', [bano.id, inactivo.id]);
    await paquete('Paquete oculto', [bano.id], { visiblePublico: false });

    const activa = await prisma.categoriaProducto.create({ data: { nombre: 'Higiene' } });
    const apagada = await prisma.categoriaProducto.create({ data: { nombre: 'Descontinuada', activo: false } });
    const producto = (nombre: string, extra: object = {}) =>
      prisma.producto.create({
        data: { nombre, categoriaId: activa.id, precioVenta: 20000, stockActual: 37, stockMinimo: 5, ...extra },
      });
    const shampoo = await producto('Shampoo');
    await producto('Pocas', { stockActual: 3 });
    await producto('Agotado', { stockActual: 0 });
    await producto('Vencido', { fechaVencimiento: enDias(-1) });
    await producto('Vence hoy', { fechaVencimiento: enDias(0) });
    const oculto = await producto('Producto oculto', { visiblePublico: false });
    await producto('Producto inactivo', { activo: false });
    await producto('De categoría inactiva', { categoriaId: apagada.id });

    const promo = (nombre: string, extra: object = {}) =>
      prisma.promocion.create({
        data: { nombre, tipoDescuento: 'PORCENTAJE', valor: 10, aplicaA: 'SERVICIO', referenciaId: bano.id, ...extra },
      });
    await promo('Baño 10');
    await promo('Baño 20', { valor: 20 });
    await promo('Dos por uno', { tipoDescuento: 'DOS_POR_UNO', aplicaA: 'PRODUCTO', referenciaId: shampoo.id });
    await promo('Vencida', { fechaFin: enDias(-1) });
    await promo('Programada', { fechaInicio: enDias(5) });
    await promo('Privada', { visiblePublico: false });
    await promo('Desactivada', { activo: false });
    await promo('De ítem oculto', { aplicaA: 'PRODUCTO', referenciaId: oculto.id });

    const campana = (titulo: string, extra: object = {}) =>
      prisma.campanaFidelizacion.create({
        data: {
          titulo,
          descripcion: 'Descripción',
          tipoMeta: 'MONTO',
          valorMeta: 100000,
          periodicidad: 'MES',
          recompensaDescripcion: 'Premio',
          ...extra,
        },
      });
    await campana('Pública');
    await campana('Privada', { visiblePublico: false });
    await campana('Pausada', { activo: false });
    await campana('Terminada', { fechaFin: enDias(-1) });
  }

  it('no exige sesión y publica solo lo activo y visible', async () => {
    await sembrar();
    const { status, body } = await request(app).get('/api/publico/catalogo');
    expect(status).toBe(200);
    expect(nombres(body.servicios)).toEqual(['Baño']);
    expect(nombres(body.paquetes)).toEqual(['Spa']);
    expect(body.paquetes[0].servicios).toEqual(['Baño', 'Solo en paquete']);
    expect(nombres(body.productos)).toEqual(['Agotado', 'Pocas', 'Shampoo', 'Vence hoy']);
    expect(nombres(body.categorias)).toEqual(['Higiene']);
    expect(nombres(body.promociones)).toEqual(['Baño 10', 'Baño 20', 'Dos por uno']);
    expect(body.campanas.map((c: { titulo: string }) => c.titulo)).toEqual(['Pública']);
  });

  it('indica disponibilidad sin exponer stock, vencimiento ni datos internos', async () => {
    await sembrar();
    const { productos } = await catalogo();
    expect(
      Object.fromEntries(productos.map((p: { nombre: string; disponibilidad: string }) => [p.nombre, p.disponibilidad])),
    ).toEqual({ Agotado: 'AGOTADO', Pocas: 'ULTIMAS_UNIDADES', Shampoo: 'DISPONIBLE', 'Vence hoy': 'DISPONIBLE' });
    expect(Object.keys(productos[0]).sort()).toEqual(
      ['categoria', 'categoriaId', 'descripcion', 'disponibilidad', 'id', 'imagenUrl', 'nombre', 'precio', 'promocion'],
    );
    expect(JSON.stringify(productos)).not.toMatch(/stock|fechaVencimiento|activo|visiblePublico/);
  });

  it('calcula el mejor precio promocional en el servidor', async () => {
    await sembrar();
    const { servicios, productos } = await catalogo();
    expect(servicios[0].promocion).toEqual({ nombre: 'Baño 20', tipoDescuento: 'PORCENTAJE', precioPromocional: 24000 });
    const shampoo = productos.find((p: { nombre: string }) => p.nombre === 'Shampoo');
    expect(shampoo.promocion).toEqual({ nombre: 'Dos por uno', tipoDescuento: 'DOS_POR_UNO', precioPromocional: null });
  });

  it('retira los ganadores cuya fecha límite ya pasó, sin exponer la fecha', async () => {
    const base = { premio: 'Premio', categoriaPeriodo: 'MENSUAL' as const, fechaEntrega: enDias(-10), autorizacionCliente: true };
    await prisma.publicacionGanador.createMany({
      data: [
        { ...base, nombreGanador: 'Sin límite', orden: 1 },
        { ...base, nombreGanador: 'Vence hoy', visibleHasta: enDias(0), orden: 2 },
        { ...base, nombreGanador: 'Venció ayer', visibleHasta: enDias(-1), orden: 3 },
      ],
    });
    const { ganadores } = await catalogo();
    expect(ganadores.map((g: { nombreGanador: string }) => g.nombreGanador)).toEqual(['Sin límite', 'Vence hoy']);
    expect(JSON.stringify(ganadores)).not.toMatch(/visibleHasta|expirado/);
    expect(await prisma.publicacionGanador.count()).toBe(3);
  });

  it('sirve el sitemap en la raíz', async () => {
    const respuesta = await request(app).get('/sitemap.xml');
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers['content-type']).toContain('application/xml');
    expect(respuesta.text).toContain('<loc>');
    expect(respuesta.text).not.toMatch(/panel|login/);
  });
});

describe('consultor público de fidelización', () => {
  async function sembrar() {
    await crearSesionConPermisos(app, ['ventas.registrar'], 'caja@prueba.test');
    const usuario = await prisma.usuario.findFirstOrThrow();
    const cliente = await prisma.propietario.create({
      data: {
        documento: '1234567',
        nombreCompleto: 'María Fernanda Gómez Ruiz',
        telefono: '3009998877',
        correo: 'maria@correo.test',
        direccion: 'Carrera Secreta 45',
        mascotas: { create: [{ nombre: 'Firulais', especie: 'PERRO' }] },
      },
    });
    const campana = (titulo: string, extra: object = {}) =>
      prisma.campanaFidelizacion.create({
        data: {
          titulo,
          descripcion: 'Descripción',
          tipoMeta: 'MONTO',
          valorMeta: 100000,
          periodicidad: 'MES',
          recompensaDescripcion: `Premio de ${titulo}`,
          ...extra,
        },
      });
    const enCurso = await campana('En curso');
    const alcanzada = await campana('Alcanzada', { tipoMeta: 'CANTIDAD_COMPRAS', valorMeta: 1 });
    const reclamada = await campana('Reclamada', { valorMeta: 10000 });
    await campana('Interna', { visiblePublico: false });
    await campana('Pausada', { activo: false });
    await prisma.venta.create({
      data: {
        propietarioId: cliente.id,
        usuarioId: usuario.id,
        subtotal: 40000,
        total: 40000,
        metodoPago: 'EFECTIVO',
        detalles: {
          create: [
            {
              tipoItem: 'SERVICIO',
              referenciaId: 1,
              descripcionHistorica: 'Baño',
              cantidad: 1,
              precioUnitario: 40000,
              subtotal: 40000,
            },
          ],
        },
      },
    });
    const { periodoClave } = { periodoClave: diaDeNegocio().slice(0, 7) };
    await prisma.redencionFidelizacion.create({
      data: { campanaId: reclamada.id, propietarioId: cliente.id, periodoClave, entregadoPorId: usuario.id },
    });
    return { cliente, enCurso, alcanzada };
  }

  it('calcula avance y estado de las campañas publicadas, aceptando el documento con puntos', async () => {
    await sembrar();
    const { status, body } = await consultar({ documento: '1.234.567' });
    expect(status).toBe(200);
    expect(body.encontrado).toBe(true);
    expect(body.nombre).toBe('María');
    expect(body.campanas.map((c: { titulo: string; estado: string }) => [c.titulo, c.estado])).toEqual([
      ['En curso', 'EN_PROGRESO'],
      ['Alcanzada', 'META_ALCANZADA'],
      ['Reclamada', 'REDIMIDO'],
    ]);
    expect(body.campanas[0]).toMatchObject({ acumulado: 40000, meta: 100000, faltante: 60000, porcentaje: 40 });
  });

  it('privacidad: solo el primer nombre y el progreso, sin datos personales ni historial', async () => {
    await sembrar();
    const { body, headers } = await consultar({ documento: '1234567' });
    expect(Object.keys(body).sort()).toEqual(['campanas', 'encontrado', 'nombre']);
    expect(Object.keys(body.campanas[0]).sort()).toEqual(
      [
        'acumulado',
        'estado',
        'faltante',
        'id',
        'meta',
        'periodicidad',
        'periodoDesde',
        'periodoHasta',
        'porcentaje',
        'recompensa',
        'tipoMeta',
        'titulo',
      ],
    );
    const texto = JSON.stringify(body);
    for (const secreto of ['Gómez', 'Fernanda', '3009998877', 'maria@correo.test', 'Secreta', 'Firulais', '1234567', 'Baño']) {
      expect(texto).not.toContain(secreto);
    }
    expect(headers['cache-control']).toBe('no-store');
  });

  it('documento inexistente o inactivo recibe la misma respuesta neutra', async () => {
    const { cliente } = await sembrar();
    const inexistente = await consultar({ documento: '99999999' });
    await prisma.propietario.update({ where: { id: cliente.id }, data: { activo: false } });
    const inactivo = await consultar({ documento: '1234567' });
    expect(inexistente.status).toBe(200);
    expect(inexistente.body).toEqual(inactivo.body);
    expect(inexistente.body.encontrado).toBe(false);
  });

  it('valida el documento y rechaza campos extra', async () => {
    expect((await consultar({})).status).toBe(400);
    expect((await consultar({ documento: 'abc' })).status).toBe(400);
    expect((await consultar({ documento: '123456', id: 1 })).status).toBe(400);
    expect((await request(app).get('/api/publico/fidelizacion/consultar')).status).toBe(404);
  });

  it(`limita a ${CONSULTAS_POR_VENTANA} consultas por ventana (los intentos inválidos también cuentan)`, async () => {
    for (let intento = 0; intento < CONSULTAS_POR_VENTANA; intento += 1) {
      const { status } = await consultar({ documento: intento % 2 ? 'x' : '99999999' });
      expect(status).not.toBe(429);
    }
    const bloqueada = await consultar({ documento: '99999999' });
    expect(bloqueada.status).toBe(429);
    expect(bloqueada.body.codigo).toBe('DEMASIADAS_SOLICITUDES');
    // El catálogo no comparte ese cupo.
    expect((await request(app).get('/api/publico/catalogo')).status).toBe(200);
  });
});
