// Datos de demostración para DESARROLLO: BORRA todo y carga un prototipo completo.
// Uso: npm run seed:demo. No reemplaza a seed.ts (instalaciones limpias); lo ejecuta como base.
import { execFileSync } from 'node:child_process';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import { Prisma, PrismaClient, type MetodoPago, type TipoDescuento, type TipoItemVenta } from '@prisma/client';
import { env } from '../src/config/env.js';
import { CARPETA_IMAGENES_GALERIA } from '../src/config/multer.js';
import { generarNombreImagen } from '../src/utils/archivos.js';
import { inicioDeDiaNegocio } from '../src/utils/ordenes.js';
import { calcularDescuento, diaAFecha, diaDeNegocio, textoPromocion } from '../src/utils/promociones.js';
import { cargarCitas } from './seed-demo-citas.js';
import { cargarTrabajadores } from './seed-demo-trabajadores.js';
import { cargarGanadores } from './seed-demo-ganadores.js';
import { ilustracionMascota, type EstiloMascota } from './seed-demo-imagenes.js';

const ADMIN = { nombre: 'Camila Restrepo', correo: 'admin@demo.com', password: 'Admin-Demo-2026' };
const RECEPCION = { nombre: 'Andrés Gómez', correo: 'recepcion@demo.com', password: 'Recepcion-Demo-2026' };

const prisma = new PrismaClient();

// ---------------------------------------------------------------------------
// Protección: solo una base local de desarrollo.
// ---------------------------------------------------------------------------
function exigirBaseDeDesarrollo(): void {
  const url = new URL(env.DATABASE_URL);
  const base = url.pathname.slice(1);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (env.NODE_ENV !== 'development' || !local || base.endsWith('_test')) {
    throw new Error(`seed:demo solo corre contra una base local de desarrollo (recibido: ${url.hostname}/${base})`);
  }
  console.log(`Base de desarrollo: ${url.hostname}/${base}`);
}

// ---------------------------------------------------------------------------
// Limpieza
// ---------------------------------------------------------------------------
async function vaciarTablas(): Promise<void> {
  // Orden seguro para las llaves foráneas.
  await prisma.$transaction([
    prisma.redencionFidelizacion.deleteMany(),
    prisma.publicacionGanador.deleteMany(),
    prisma.citaServicio.deleteMany(),
    prisma.cita.deleteMany(),
    prisma.horarioTrabajador.deleteMany(),
    prisma.perfilTrabajador.deleteMany(),
    prisma.ordenDetalle.deleteMany(),
    prisma.ordenServicio.deleteMany(),
    prisma.ventaDetalle.deleteMany(),
    prisma.venta.deleteMany(),
    prisma.campanaFidelizacion.deleteMany(),
    prisma.mascota.deleteMany(),
    prisma.propietario.deleteMany(),
    prisma.producto.deleteMany(),
    prisma.categoriaProducto.deleteMany(),
    prisma.paqueteServicio.deleteMany(),
    prisma.paquete.deleteMany(),
    prisma.servicio.deleteMany(),
    prisma.promocion.deleteMany(),
    prisma.publicacionGaleria.deleteMany(),
    prisma.configuracionNegocio.deleteMany(),
    prisma.usuario.deleteMany(),
    prisma.rolPermiso.deleteMany(),
    prisma.rol.deleteMany(),
    prisma.permiso.deleteMany(),
  ]);
}

// Borra los archivos subidos (conserva las carpetas y los .gitkeep).
async function vaciarCarpeta(carpeta: string): Promise<number> {
  const entradas = await readdir(carpeta, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  let borrados = 0;
  for (const entrada of entradas) {
    const ruta = join(carpeta, entrada.name);
    if (entrada.isDirectory()) borrados += await vaciarCarpeta(ruta);
    else if (entrada.name !== '.gitkeep') {
      await rm(ruta, { force: true });
      borrados += 1;
    }
  }
  return borrados;
}

// seed.ts sin cambios: permisos, roles, administrador, servicios base, categorías y configuración.
function ejecutarSeedBase(): void {
  execFileSync(process.execPath, ['--import', 'tsx', 'prisma/seed.ts'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    stdio: 'inherit',
    env: {
      ...process.env,
      SEED_ADMIN_NOMBRE: ADMIN.nombre,
      SEED_ADMIN_CORREO: ADMIN.correo,
      SEED_ADMIN_PASSWORD: ADMIN.password,
    },
  });
}

// ---------------------------------------------------------------------------
// Fechas (relativas al día en que se ejecuta, hora de Colombia)
// ---------------------------------------------------------------------------
const AHORA = new Date();
const HOY = diaDeNegocio(AHORA);
const [ANIO = 0, MES = 0, DIA = 0] = HOY.split('-').map(Number);

const diaCalendario = (anio: number, mes: number, dia: number) =>
  new Date(Date.UTC(anio, mes - 1, dia)).toISOString().slice(0, 10);

// Instante a una hora del negocio; lo de hoy nunca queda en el futuro.
function instante(dia: string, hora: number): Date {
  const fecha = new Date(inicioDeDiaNegocio(dia).getTime() + hora * 3_600_000);
  if (fecha <= AHORA) return fecha;
  const transcurrido = AHORA.getTime() - inicioDeDiaNegocio(HOY).getTime();
  return new Date(inicioDeDiaNegocio(HOY).getTime() + transcurrido * (hora / 24));
}

// "Hace n días" sin salirse del mes actual (para las metas mensuales).
const esteMes = (haceDias: number, hora: number) => instante(diaCalendario(ANIO, MES, Math.max(1, DIA - haceDias)), hora);
const mesesAtras = (meses: number, dia: number, hora: number) => instante(diaCalendario(ANIO, MES - meses, dia), hora);

// ---------------------------------------------------------------------------
// Datos
// ---------------------------------------------------------------------------
interface ItemCatalogo {
  tipo: TipoItemVenta;
  id: number;
  nombre: string;
  precio: Prisma.Decimal;
  incluye: string | null;
}

interface PromoCargada {
  id: number;
  nombre: string;
  tipoDescuento: TipoDescuento;
  valor: Prisma.Decimal;
}

interface Linea {
  item: ItemCatalogo;
  cantidad?: number;
  promo?: PromoCargada;
}

function calcularLineaDemo({ item, cantidad = 1, promo }: Linea) {
  const subtotal = item.precio.times(cantidad);
  const descuento = promo ? calcularDescuento(promo, item.precio, cantidad).descuento : new Prisma.Decimal(0);
  return {
    cantidad,
    subtotal,
    descuento,
    neto: subtotal.minus(descuento),
    promocionId: promo?.id ?? null,
    promocionDescripcion: promo ? textoPromocion(promo) : null,
  };
}

interface DatosVenta {
  fecha: Date;
  usuarioId: number;
  propietarioId: number | null;
  mascotaId?: number;
  lineas: Linea[];
  metodo?: MetodoPago;
}

async function crearVenta({ fecha, usuarioId, propietarioId, mascotaId, lineas, metodo = 'EFECTIVO' }: DatosVenta) {
  const calculadas = lineas.map((linea) => ({ linea, ...calcularLineaDemo(linea) }));
  const sumar = (valores: Prisma.Decimal[]) => valores.reduce((a, b) => a.plus(b), new Prisma.Decimal(0));
  return prisma.venta.create({
    data: {
      fechaVenta: fecha,
      usuarioId,
      propietarioId,
      metodoPago: metodo,
      subtotal: sumar(calculadas.map((c) => c.subtotal)),
      descuentoTotal: sumar(calculadas.map((c) => c.descuento)),
      total: sumar(calculadas.map((c) => c.neto)),
      detalles: {
        create: calculadas.map(({ linea, cantidad, descuento, neto, promocionId, promocionDescripcion }) => ({
          tipoItem: linea.item.tipo,
          referenciaId: linea.item.id,
          mascotaId: linea.item.tipo === 'PRODUCTO' ? null : (mascotaId ?? null),
          descripcionHistorica: linea.item.nombre,
          cantidad,
          precioUnitario: linea.item.precio,
          descuentoAplicado: descuento,
          subtotal: neto,
          promocionId,
          promocionDescripcion,
          incluye: linea.item.incluye,
        })),
      },
    },
  });
}

interface DatosOrden {
  fecha: Date;
  usuarioId: number;
  mascotaId: number;
  estado: 'PENDIENTE' | 'EN_PROCESO' | 'FINALIZADO';
  lineas: Linea[];
  observaciones?: string;
  ventaId?: number;
}

async function crearOrden({ fecha, usuarioId, mascotaId, estado, lineas, observaciones, ventaId }: DatosOrden) {
  await prisma.ordenServicio.create({
    data: {
      fechaAtencion: fecha,
      usuarioId,
      mascotaId,
      estado,
      observaciones: observaciones ?? null,
      ventaId: ventaId ?? null,
      detalles: {
        create: lineas.map((linea) => {
          const calculada = calcularLineaDemo(linea);
          return {
            tipoItem: linea.item.tipo === 'PAQUETE' ? ('PAQUETE' as const) : ('SERVICIO' as const),
            referenciaId: linea.item.id,
            descripcion: linea.item.nombre,
            precioAplicado: linea.item.precio,
            cantidad: calculada.cantidad,
            descuentoAplicado: calculada.descuento,
            promocionId: calculada.promocionId,
            promocionDescripcion: calculada.promocionDescripcion,
            incluye: linea.item.incluye,
          };
        }),
      },
    },
  });
}

async function cargarDemo(): Promise<void> {
  // --- Usuarios ---
  const admin = await prisma.usuario.findUniqueOrThrow({ where: { correo: ADMIN.correo } });
  const rolRecepcion = await prisma.rol.findUniqueOrThrow({ where: { nombre: 'Recepcionista / Peluquero' } });
  const recepcion = await prisma.usuario.create({
    data: {
      nombreCompleto: RECEPCION.nombre,
      correo: RECEPCION.correo,
      passwordHash: await bcrypt.hash(RECEPCION.password, 12),
      rolId: rolRecepcion.id,
    },
  });

  // --- Datos del negocio ---
  const negocio = await prisma.configuracionNegocio.findFirstOrThrow();
  await prisma.configuracionNegocio.update({
    where: { id: negocio.id },
    data: {
      nombreComercial: 'Perruquería Amor & Vida',
      descripcionSeo:
        'Baño, peluquería y mimos para perros y gatos. Atendemos a tu mascota con paciencia, cariño y productos de calidad.',
      direccion: 'Carrera 76 # 39-20',
      barrio: 'Laureles',
      ciudad: 'Medellín',
      telefono: '604 444 1234',
      whatsapp: '573001234567',
      horarios: 'Lunes a sábado: 8:00 a. m. a 6:00 p. m.\nDomingos y festivos: 9:00 a. m. a 1:00 p. m.',
      urlGoogleMaps: 'https://www.google.com/maps/search/?api=1&query=Laureles+Medellin',
      instagramUrl: 'https://www.instagram.com/perruqueriaamoryvida.demo',
      facebookUrl: 'https://www.facebook.com/perruqueriaamoryvida.demo',
      tiktokUrl: 'https://www.tiktok.com/@perruqueriaamoryvida.demo',
    },
  });

  // --- Servicios ---
  const servicio = async (nombre: string, precio: number, descripcion: string): Promise<ItemCatalogo> => {
    const existente = await prisma.servicio.findFirst({ where: { nombre } });
    const datos = { nombre, precio, descripcion };
    const guardado = existente
      ? await prisma.servicio.update({ where: { id: existente.id }, data: datos })
      : await prisma.servicio.create({ data: datos });
    return { tipo: 'SERVICIO', id: guardado.id, nombre, precio: guardado.precio, incluye: null };
  };
  const bano = await servicio('Baño', 30000, 'Baño con champú suave, secado y cepillado.');
  const peluqueria = await servicio('Peluquería', 45000, 'Corte según la raza o el estilo que prefieras.');
  const unas = await servicio('Corte de uñas', 15000, 'Corte y limado sin estrés.');
  const oidos = await servicio('Limpieza de oídos', 15000, 'Limpieza cuidadosa para prevenir infecciones.');
  const tintura = await servicio('Tintura / Colorimetría', 40000, 'Color temporal con productos aptos para mascotas.');
  const medicado = await servicio('Baño medicado', 48000, 'Para piel sensible, alergias o control de parásitos.');

  // --- Paquetes ---
  const paquete = async (nombre: string, precio: number, descripcion: string, incluidos: ItemCatalogo[]) => {
    const creado = await prisma.paquete.create({
      data: { nombre, precio, descripcion, servicios: { create: incluidos.map((s) => ({ servicioId: s.id })) } },
    });
    const item: ItemCatalogo = {
      tipo: 'PAQUETE',
      id: creado.id,
      nombre,
      precio: creado.precio,
      incluye: JSON.stringify(incluidos.map((s) => ({ id: s.id, nombre: s.nombre }))),
    };
    return item;
  };
  const spa = await paquete('Día de Spa Completo', 85000, 'Baño, peluquería, uñas y oídos en una sola visita.', [
    bano,
    peluqueria,
    unas,
    oidos,
  ]);
  const cachorro = await paquete('Combo Cachorro Consentido', 48000, 'La primera visita, suave y sin afán.', [
    bano,
    unas,
    oidos,
  ]);
  await paquete('Piel Sana', 55000, 'Baño medicado con limpieza de oídos.', [medicado, oidos]);

  // --- Categorías y productos ---
  const categorias = new Map((await prisma.categoriaProducto.findMany()).map((c) => [c.nombre, c.id]));
  const producto = async (
    categoria: string,
    nombre: string,
    precio: number,
    stockActual: number,
    descripcion: string,
    stockMinimo = 5,
    mesesVence?: number,
  ): Promise<ItemCatalogo> => {
    const categoriaId = categorias.get(categoria);
    if (categoriaId === undefined) throw new Error(`Categoría no encontrada: ${categoria}`);
    const creado = await prisma.producto.create({
      data: {
        categoriaId,
        nombre,
        descripcion,
        precioVenta: precio,
        stockActual,
        stockMinimo,
        fechaVencimiento: mesesVence ? diaAFecha(diaCalendario(ANIO, MES + mesesVence, 15)) : null,
      },
    });
    return { tipo: 'PRODUCTO', id: creado.id, nombre, precio: creado.precioVenta, incluye: null };
  };
  const shampoo = await producto('Shampoo', 'Shampoo hipoalergénico 500 ml', 32000, 18, 'Para piel sensible.', 5, 14);
  await producto('Shampoo', 'Shampoo antipulgas 250 ml', 25000, 12, 'Ayuda a controlar pulgas.', 5, 10);
  const mordedor = await producto('Juguetes', 'Mordedor en forma de hueso', 18000, 25, 'Caucho resistente.');
  const pelota = await producto('Juguetes', 'Pelota de caucho resistente', 12000, 30, 'Rebota y flota.');
  await producto('Juguetes', 'Ratón de peluche para gato', 9000, 0, 'Con cascabel.');
  const collar = await producto('Collares', 'Collar reflectivo ajustable', 22000, 15, 'Visible de noche.');
  await producto('Collares', 'Pechera acolchada talla M', 45000, 2, 'Cómoda para paseos largos.');
  await producto('Vitaminas', 'Multivitamínico canino', 45000, 3, 'Refuerza defensas y pelaje.', 5, 9);
  const omega = await producto('Vitaminas', 'Omega 3 para gatos', 38000, 11, 'Piel y pelaje saludables.', 5, 12);
  const desparasitante = await producto('Desparasitantes', 'Desparasitante oral 10 kg', 25000, 20, 'Una tableta por toma.', 5, 16);
  await producto('Toallas', 'Toalla de microfibra grande', 28000, 14, 'Seca en minutos.');
  const plato = await producto('Platos', 'Plato antideslizante de acero', 19000, 9, 'Fácil de lavar.');

  // --- Promociones vigentes ---
  const vigencia = { fechaInicio: diaAFecha(diaCalendario(ANIO, MES, 1)), fechaFin: diaAFecha(diaCalendario(ANIO, MES + 2, 0)) };
  const promoBano = await prisma.promocion.create({
    data: { nombre: '20 % en baño', descripcion: 'Consiente a tu peludo por menos.', tipoDescuento: 'PORCENTAJE', valor: 20, aplicaA: 'SERVICIO', referenciaId: bano.id, ...vigencia },
  });
  const promoSpa = await prisma.promocion.create({
    data: { nombre: 'Spa de temporada', descripcion: 'El día de spa completo a precio especial.', tipoDescuento: 'PRECIO_FIJO', valor: 69900, aplicaA: 'PAQUETE', referenciaId: spa.id, ...vigencia },
  });
  const promoPelota = await prisma.promocion.create({
    data: { nombre: '2x1 en pelotas', descripcion: 'Lleva dos y paga una.', tipoDescuento: 'DOS_POR_UNO', valor: 0, aplicaA: 'PRODUCTO', referenciaId: pelota.id, ...vigencia },
  });

  // --- Propietarios y mascotas ---
  const propietario = (documento: string, nombreCompleto: string, telefono: string, direccion: string) =>
    prisma.propietario.create({
      data: {
        documento,
        nombreCompleto,
        telefono,
        direccion,
        correo: `${nombreCompleto.split(' ')[0]?.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()}@ejemplo.com`,
      },
    });
  const laura = await propietario('100001', 'Laura Martínez Ríos', '300 000 0001', 'Calle 33 # 70-12');
  const carlos = await propietario('100002', 'Carlos Arango Vélez', '300 000 0002', 'Carrera 80 # 45-30');
  const diana = await propietario('100003', 'Diana Salazar Ochoa', '300 000 0003', 'Circular 4 # 71-18');
  const julian = await propietario('1017000004', 'Julián Herrera Mesa', '300 000 0004', 'Calle 44 # 82-05');
  const marcela = await propietario('43000005', 'Marcela Londoño Gil', '300 000 0005', 'Transversal 39 # 74-50');
  const felipe = await propietario('71000006', 'Felipe Zapata Correa', '300 000 0006', 'Carrera 65 # 48-22');

  const mascota = (
    propietarioId: number,
    nombre: string,
    especie: 'PERRO' | 'GATO',
    raza: string,
    nacimiento: string,
    descripcion: string,
    temperamento: 'DOCIL' | 'NERVIOSO' | 'BRAVO' = 'DOCIL',
  ) =>
    prisma.mascota.create({
      data: {
        propietarioId,
        nombre,
        especie,
        raza,
        fechaNacimiento: diaAFecha(nacimiento),
        descripcion,
        temperamento,
        esBravo: temperamento === 'BRAVO',
      },
    });
  const lulu = await mascota(laura.id, 'Lulú', 'PERRO', 'French Poodle', '2022-03-14', 'Le encanta el secador tibio.');
  const michi = await mascota(laura.id, 'Michi', 'GATO', 'Criollo', '2023-07-02', 'Tímido al llegar.', 'NERVIOSO');
  const max = await mascota(carlos.id, 'Max', 'PERRO', 'Golden Retriever', '2021-01-20', 'Muy juguetón.');
  const rocky = await mascota(diana.id, 'Rocky', 'PERRO', 'Pinscher', '2020-09-08', 'Muerde al cortar las uñas: usar bozal.', 'BRAVO');
  const nala = await mascota(diana.id, 'Nala', 'GATO', 'Persa', '2022-11-30', 'Cepillado frecuente para evitar nudos.');
  const toby = await mascota(julian.id, 'Toby', 'PERRO', 'Schnauzer', '2023-05-17', 'Piel sensible.');
  const coco = await mascota(marcela.id, 'Coco', 'PERRO', 'Shih Tzu', '2025-02-10', 'Cachorro en adaptación.', 'NERVIOSO');
  const simon = await mascota(felipe.id, 'Simón', 'GATO', 'Siamés', '2019-06-25', 'Tranquilo y conversador.');

  // --- Visitas cobradas: orden finalizada + venta vinculada ---
  const visita = async (
    fecha: Date,
    dueno: number,
    pet: number,
    lineas: Linea[],
    opciones: { productos?: Linea[]; metodo?: MetodoPago; usuarioId?: number; observaciones?: string } = {},
  ) => {
    const usuarioId = opciones.usuarioId ?? recepcion.id;
    const venta = await crearVenta({
      fecha,
      usuarioId,
      propietarioId: dueno,
      mascotaId: pet,
      lineas: [...lineas, ...(opciones.productos ?? [])],
      metodo: opciones.metodo,
    });
    await crearOrden({
      fecha,
      usuarioId,
      mascotaId: pet,
      estado: 'FINALIZADO',
      lineas,
      observaciones: opciones.observaciones,
      ventaId: venta.id,
    });
  };
  const compra = (fecha: Date, dueno: number | null, lineas: Linea[], metodo: MetodoPago = 'EFECTIVO') =>
    crearVenta({ fecha, usuarioId: recepcion.id, propietarioId: dueno, lineas, metodo });

  // Fidelización, mes actual.
  // 100001: $60.000 en 3 compras (75 % de ambas metas).
  await visita(esteMes(5, 10), laura.id, lulu.id, [{ item: bano }], { observaciones: 'Quedó muy suave.' });
  await visita(esteMes(3, 11), laura.id, michi.id, [{ item: unas }], { metodo: 'TRANSFERENCIA' });
  await visita(esteMes(0, 9), laura.id, lulu.id, [{ item: oidos }], { metodo: 'TARJETA' });
  // 100002: meta alcanzada (4 compras, $108.000).
  await visita(esteMes(6, 9), carlos.id, max.id, [{ item: peluqueria }], { metodo: 'TARJETA' });
  await visita(esteMes(4, 15), carlos.id, max.id, [{ item: unas }]);
  await visita(esteMes(2, 10), carlos.id, max.id, [{ item: bano }], { metodo: 'TRANSFERENCIA' });
  await compra(esteMes(0, 11), carlos.id, [{ item: mordedor }]);
  // 100003: meta alcanzada y premios ya entregados.
  await visita(esteMes(6, 11), diana.id, rocky.id, [{ item: medicado }], { usuarioId: admin.id, observaciones: 'Se usó bozal.' });
  await visita(esteMes(5, 16), diana.id, nala.id, [{ item: peluqueria }], { metodo: 'TARJETA' });
  await visita(esteMes(3, 9), diana.id, rocky.id, [{ item: oidos }]);
  await compra(esteMes(1, 17), diana.id, [{ item: desparasitante }], 'TRANSFERENCIA');

  // Otros clientes: hoy y este mes.
  await visita(esteMes(0, 8), julian.id, toby.id, [{ item: spa, promo: promoSpa }], { productos: [{ item: shampoo }], metodo: 'TARJETA' });
  await compra(esteMes(0, 12), null, [{ item: pelota, cantidad: 2, promo: promoPelota }, { item: plato }]);
  await visita(esteMes(1, 10), marcela.id, coco.id, [{ item: cachorro }], { metodo: 'TRANSFERENCIA' });
  await visita(esteMes(4, 14), felipe.id, simon.id, [{ item: bano, promo: promoBano }], { productos: [{ item: omega }] });

  // Mes pasado.
  await visita(mesesAtras(1, 3, 10), laura.id, lulu.id, [{ item: spa }], { metodo: 'TARJETA' });
  await visita(mesesAtras(1, 6, 11), carlos.id, max.id, [{ item: bano }], { productos: [{ item: collar }] });
  await visita(mesesAtras(1, 9, 9), julian.id, toby.id, [{ item: medicado }], { metodo: 'TRANSFERENCIA' });
  await compra(mesesAtras(1, 12, 16), null, [{ item: pelota, cantidad: 3 }]);
  await visita(mesesAtras(1, 14, 10), diana.id, rocky.id, [{ item: bano }, { item: unas }]);
  await visita(mesesAtras(1, 18, 15), felipe.id, simon.id, [{ item: peluqueria }], { metodo: 'TARJETA' });
  await visita(mesesAtras(1, 21, 11), marcela.id, coco.id, [{ item: cachorro }]);
  await compra(mesesAtras(1, 24, 13), marcela.id, [{ item: shampoo }, { item: desparasitante }], 'TRANSFERENCIA');
  await visita(mesesAtras(1, 27, 10), laura.id, lulu.id, [{ item: bano }, { item: tintura }], { observaciones: 'Moño morado de regalo.' });

  // Meses anteriores (gráfico anual e historial de visitas).
  await visita(mesesAtras(2, 8, 10), laura.id, lulu.id, [{ item: peluqueria }]);
  await visita(mesesAtras(2, 22, 14), carlos.id, max.id, [{ item: spa }], { metodo: 'TARJETA' });
  await compra(mesesAtras(2, 25, 12), null, [{ item: omega }, { item: collar }]);
  await visita(mesesAtras(3, 5, 9), laura.id, lulu.id, [{ item: bano }, { item: unas }]);
  await visita(mesesAtras(3, 19, 11), diana.id, nala.id, [{ item: peluqueria }], { metodo: 'TRANSFERENCIA' });
  await visita(mesesAtras(4, 11, 10), carlos.id, max.id, [{ item: bano }]);
  await compra(mesesAtras(4, 20, 16), julian.id, [{ item: shampoo, cantidad: 2 }]);
  await visita(mesesAtras(5, 15, 10), felipe.id, simon.id, [{ item: bano }, { item: oidos }]);

  // --- Órdenes abiertas ---
  await crearOrden({ fecha: esteMes(0, 14), usuarioId: recepcion.id, mascotaId: rocky.id, estado: 'EN_PROCESO', lineas: [{ item: bano, promo: promoBano }], observaciones: 'Cuidado: es bravo.' });
  await crearOrden({ fecha: esteMes(0, 15), usuarioId: recepcion.id, mascotaId: toby.id, estado: 'EN_PROCESO', lineas: [{ item: peluqueria }] });
  await crearOrden({ fecha: esteMes(0, 16), usuarioId: recepcion.id, mascotaId: coco.id, estado: 'PENDIENTE', lineas: [{ item: cachorro }] });
  await crearOrden({ fecha: esteMes(0, 17), usuarioId: recepcion.id, mascotaId: nala.id, estado: 'PENDIENTE', lineas: [{ item: unas }, { item: oidos }] });
  // Finalizada sin cobrar, para probar el cobro en caja.
  await crearOrden({ fecha: esteMes(0, 10), usuarioId: recepcion.id, mascotaId: simon.id, estado: 'FINALIZADO', lineas: [{ item: bano, promo: promoBano }], observaciones: 'Pendiente de pago.' });

  // --- Fidelización ---
  const campanaMonto = await prisma.campanaFidelizacion.create({
    data: {
      titulo: 'Cliente consentido del mes',
      descripcion: 'Acumula compras y servicios durante el mes.',
      tipoMeta: 'MONTO',
      valorMeta: 80000,
      periodicidad: 'MES',
      recompensaDescripcion: 'Shampoo gratis',
    },
  });
  const campanaVisitas = await prisma.campanaFidelizacion.create({
    data: {
      titulo: 'Cuatro visitas, un mimo',
      descripcion: 'Completa 4 visitas o compras en el mes.',
      tipoMeta: 'CANTIDAD_COMPRAS',
      valorMeta: 4,
      periodicidad: 'MES',
      recompensaDescripcion: 'Corte de uñas gratis',
    },
  });
  for (const campana of [campanaMonto, campanaVisitas]) {
    await prisma.redencionFidelizacion.create({
      data: { campanaId: campana.id, propietarioId: diana.id, periodoClave: HOY.slice(0, 7), entregadoPorId: admin.id },
    });
  }

  await cargarGaleria();
  await cargarGanadores(prisma);
  // Contraseña de demostración común para los trabajadores (cámbiala desde el panel).
  await cargarTrabajadores(prisma, () => 'Equipo-Demo-2026');
  await cargarCitas(prisma);
}

async function cargarGaleria(): Promise<void> {
  await mkdir(CARPETA_IMAGENES_GALERIA, { recursive: true });
  let orden = 0;

  const guardar = async (id: number, campo: string, contenido: Buffer) => {
    const nombre = generarNombreImagen(`galeria-${id}-${campo}`, 'png');
    await writeFile(join(CARPETA_IMAGENES_GALERIA, nombre), contenido);
    return nombre;
  };

  const transformacion = async (titulo: string, descripcion: string, estilo: EstiloMascota) => {
    const { id } = await prisma.publicacionGaleria.create({
      data: { tipo: 'ANTES_DESPUES', titulo, descripcion, orden: (orden += 1) },
    });
    await prisma.publicacionGaleria.update({
      where: { id },
      data: {
        imagenAntesRuta: await guardar(id, 'antes', ilustracionMascota(estilo, 'antes')),
        imagenDespuesRuta: await guardar(id, 'despues', ilustracionMascota(estilo, 'despues')),
      },
    });
  };

  const poodle: EstiloMascota = { animal: 'perro', pelaje: [240, 214, 180], detalle: [205, 160, 118], fondoAntes: [190, 182, 176], fondoDespues: [248, 198, 220] };
  const gato: EstiloMascota = { animal: 'gato', pelaje: [196, 198, 214], detalle: [240, 170, 190], fondoAntes: [178, 174, 170], fondoDespues: [205, 184, 232] };
  await transformacion('Lulú, de enredada a consentida', 'Baño, desenredado y corte con moño.', poodle);
  await transformacion('Nala estrena look', 'Cepillado profundo para decirle adiós a los nudos.', gato);

  // Videos de ejemplo (cortos libres de Blender y un Reel ficticio): reemplazar por los del negocio.
  const video = (titulo: string, descripcion: string, videoUrl: string) =>
    prisma.publicacionGaleria.create({ data: { tipo: 'VIDEO', titulo, descripcion, videoUrl, orden: (orden += 1) } });
  await video('Así es un día de spa', 'Video de ejemplo en YouTube.', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ');
  await video('Secado con paciencia', 'Video de ejemplo en YouTube Shorts.', 'https://www.youtube.com/shorts/eRsGyueVLvQ');
  const reel = await video('Antes y después en un Reel', 'Enlace de ejemplo a Instagram.', 'https://www.instagram.com/reel/DemoAmorVida1/');
  const portada: EstiloMascota = { animal: 'perro', pelaje: [222, 170, 120], detalle: [150, 100, 70], fondoAntes: [190, 182, 176], fondoDespues: [160, 120, 196] };
  await prisma.publicacionGaleria.update({
    where: { id: reel.id },
    data: { miniaturaRuta: await guardar(reel.id, 'miniatura', ilustracionMascota(portada, 'despues')) },
  });
}

async function main(): Promise<void> {
  exigirBaseDeDesarrollo();
  await vaciarTablas();
  const borrados =
    (await vaciarCarpeta(join(env.UPLOADS_DIR, 'publico'))) + (await vaciarCarpeta(join(env.UPLOADS_DIR, 'privado')));
  console.log(`Tablas vaciadas y ${borrados} archivos antiguos eliminados.`);
  ejecutarSeedBase();
  await cargarDemo();

  console.log(`
Demo cargada.

Acceso al panel
  Administrador   ${ADMIN.correo}      ${ADMIN.password}
  Recepcionista   ${RECEPCION.correo}  ${RECEPCION.password}
  Trabajadores    camila.estilista@demo.com / mateo.groomer@demo.com  Equipo-Demo-2026

Consultor de premios (página pública)
  100001  En progreso (75 %)
  100002  ¡Meta alcanzada!
  100003  Premio ya reclamado este mes
`);
}

main()
  .catch((error: unknown) => {
    console.error('Error al ejecutar el seed de demostración:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
