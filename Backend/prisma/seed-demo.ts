// Datos de demostración para DESARROLLO: BORRA todo y carga un prototipo completo (~500 registros).
// Uso: npm run seed:demo. No reemplaza a seed.ts (instalaciones limpias); lo ejecuta como base.
import { execFileSync } from 'node:child_process';
import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import { PrismaClient, type AplicaA, type TipoDescuento } from '@prisma/client';
import { env } from '../src/config/env.js';
import { CARPETA_IMAGENES_CATALOGO, CARPETA_IMAGENES_TRABAJADORES } from '../src/config/multer.js';
import { diaAFecha } from '../src/utils/promociones.js';
import { cargarCitas } from './seed-demo-citas.js';
import { cargarContenido } from './seed-demo-contenido.js';
import { cargarGanadores } from './seed-demo-ganadores.js';
import { cargarHistorial, mesActual, type Catalogo, type ItemCatalogo, type PromoCargada } from './seed-demo-historial.js';
import { estiloMascota, guardarImagenDemo, ilustracionMascota, ilustracionObjeto, type Motivo } from './seed-demo-imagenes.js';
import { cargarTrabajadores } from './seed-demo-trabajadores.js';

const RECEPCION = { nombre: 'Andrés Gómez', correo: 'recepcion@demo.com', password: 'Recepcion-Demo-2026' };
const PASSWORD_TRABAJADORES = 'Equipo-Demo-2026';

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
  // Sin administrador configurado no se borra nada.
  const faltan = ['SEED_ADMIN_NOMBRE', 'SEED_ADMIN_CORREO', 'SEED_ADMIN_PASSWORD'].filter((clave) => !process.env[clave]);
  if (faltan.length > 0) throw new Error(`Faltan variables en .env: ${faltan.join(', ')}`);
  console.log(`Base de desarrollo: ${url.hostname}/${base}`);
}

// ---------------------------------------------------------------------------
// Limpieza
// ---------------------------------------------------------------------------
async function vaciarTablas(): Promise<void> {
  // Orden seguro para las llaves foráneas.
  await prisma.$transaction([
    prisma.imagenNoticia.deleteMany(),
    prisma.noticia.deleteMany(),
    prisma.fotoAdopcion.deleteMany(),
    prisma.animalAdopcion.deleteMany(),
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

// seed.ts sin cambios: permisos, roles, administrador (de .env), servicios base, categorías y configuración.
function ejecutarSeedBase(): void {
  execFileSync(process.execPath, ['--import', 'tsx', 'prisma/seed.ts'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    stdio: 'inherit',
  });
}

// ---------------------------------------------------------------------------
// Negocio y catálogo
// ---------------------------------------------------------------------------
async function configurarNegocio(): Promise<void> {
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
      horaLimiteReservaHoy: '15:00',
      horaLimiteEntregaMascota: '16:00',
    },
  });
}

async function cargarCatalogo(): Promise<Catalogo> {
  let variante = 0;
  const imagen = (prefijo: string, contenido: Buffer) => guardarImagenDemo(CARPETA_IMAGENES_CATALOGO, prefijo, contenido);
  const objeto = (prefijo: string, motivo: Motivo) => imagen(prefijo, ilustracionObjeto(motivo, (variante += 1)));

  const servicios: ItemCatalogo[] = [];
  const datosServicios: Array<[string, number, number, string, Motivo]> = [
    ['Baño', 30000, 60, 'Baño con champú suave, secado y cepillado.', 'bano'],
    ['Peluquería', 45000, 90, 'Corte según la raza o el estilo que prefieras.', 'tijeras'],
    ['Corte de uñas', 15000, 20, 'Corte y limado sin estrés.', 'huella'],
    ['Limpieza de oídos', 15000, 20, 'Limpieza cuidadosa para prevenir infecciones.', 'oido'],
    ['Tintura / Colorimetría', 40000, 60, 'Color temporal con productos aptos para mascotas.', 'color'],
    ['Baño medicado', 48000, 75, 'Para piel sensible, alergias o control de parásitos.', 'cruz'],
  ];
  for (const [nombre, precio, duracionMinutos, descripcion, motivo] of datosServicios) {
    // seed.ts ya crea cinco: se completan en lugar de duplicarlos.
    const existente = await prisma.servicio.findFirst({ where: { nombre } });
    const data = { nombre, precio, duracionMinutos, descripcion, imagenUrl: await objeto('servicio', motivo) };
    const guardado = existente
      ? await prisma.servicio.update({ where: { id: existente.id }, data })
      : await prisma.servicio.create({ data });
    servicios.push({ tipo: 'SERVICIO', id: guardado.id, nombre, precio: guardado.precio, incluye: null });
  }
  const servicio = (nombre: string) => {
    const item = servicios.find((s) => s.nombre === nombre);
    if (!item) throw new Error(`Servicio no encontrado: ${nombre}`);
    return item;
  };

  const paquetes: ItemCatalogo[] = [];
  const datosPaquetes: Array<[string, number, string, string[]]> = [
    ['Día de Spa Completo', 85000, 'Baño, peluquería, uñas y oídos en una sola visita.', ['Baño', 'Peluquería', 'Corte de uñas', 'Limpieza de oídos']],
    ['Combo Cachorro Consentido', 48000, 'La primera visita, suave y sin afán.', ['Baño', 'Corte de uñas', 'Limpieza de oídos']],
    ['Piel Sana', 55000, 'Baño medicado con limpieza de oídos.', ['Baño medicado', 'Limpieza de oídos']],
    ['Look de Fiesta', 72000, 'Peluquería con color temporal para ocasiones especiales.', ['Peluquería', 'Tintura / Colorimetría']],
  ];
  for (const [indice, [nombre, precio, descripcion, nombres]] of datosPaquetes.entries()) {
    const incluidos = nombres.map(servicio);
    const creado = await prisma.paquete.create({
      data: {
        nombre,
        precio,
        descripcion,
        imagenUrl: await imagen('paquete', ilustracionMascota(estiloMascota(indice % 2 ? 'gato' : 'perro', indice), 'despues')),
        servicios: { create: incluidos.map((s) => ({ servicioId: s.id })) },
      },
    });
    paquetes.push({
      tipo: 'PAQUETE',
      id: creado.id,
      nombre,
      precio: creado.precio,
      incluye: JSON.stringify(incluidos.map((s) => ({ id: s.id, nombre: s.nombre }))),
    });
  }

  const categorias = new Map((await prisma.categoriaProducto.findMany()).map((c) => [c.nombre, c.id]));
  // [categoría, nombre, precio, stock, descripción, motivo, meses para vencer]; stock mínimo 5.
  const datosProductos: Array<[string, string, number, number, string, Motivo, number?]> = [
    ['Shampoo', 'Shampoo hipoalergénico 500 ml', 32000, 18, 'Para piel sensible.', 'frasco', 14],
    ['Shampoo', 'Shampoo antipulgas 250 ml', 25000, 12, 'Ayuda a controlar pulgas.', 'frasco', 10],
    ['Shampoo', 'Acondicionador desenredante', 29000, 16, 'Facilita el cepillado.', 'frasco', 12],
    ['Juguetes', 'Mordedor en forma de hueso', 18000, 25, 'Caucho resistente.', 'hueso'],
    ['Juguetes', 'Pelota de caucho resistente', 12000, 30, 'Rebota y flota.', 'pelota'],
    ['Juguetes', 'Ratón de peluche para gato', 9000, 0, 'Con cascabel.', 'huella'],
    ['Collares', 'Collar reflectivo ajustable', 22000, 15, 'Visible de noche.', 'collar'],
    ['Collares', 'Pechera acolchada talla M', 45000, 2, 'Cómoda para paseos largos.', 'collar'],
    ['Collares', 'Correa extensible 5 m', 39000, 10, 'Con freno de seguridad.', 'collar'],
    ['Vitaminas', 'Multivitamínico canino', 45000, 3, 'Refuerza defensas y pelaje.', 'pastillas', 9],
    ['Vitaminas', 'Omega 3 para gatos', 38000, 11, 'Piel y pelaje saludables.', 'pastillas', 12],
    ['Vitaminas', 'Calcio para cachorros', 33000, 8, 'Apoya huesos y dientes.', 'pastillas', 11],
    ['Desparasitantes', 'Desparasitante oral 10 kg', 25000, 20, 'Una tableta por toma.', 'pastillas', 16],
    ['Desparasitantes', 'Pipeta antipulgas para gato', 27000, 0, 'Protección mensual.', 'cruz', 13],
    ['Toallas', 'Toalla de microfibra grande', 28000, 14, 'Seca en minutos.', 'toalla'],
    ['Toallas', 'Toalla compacta de viaje', 17000, 4, 'Ligera y absorbente.', 'toalla'],
    ['Platos', 'Plato antideslizante de acero', 19000, 9, 'Fácil de lavar.', 'plato'],
    ['Platos', 'Comedero doble elevado', 46000, 7, 'Postura más cómoda al comer.', 'plato'],
  ];
  const productos: ItemCatalogo[] = [];
  for (const [categoria, nombre, precioVenta, stockActual, descripcion, motivo, meses] of datosProductos) {
    const categoriaId = categorias.get(categoria);
    if (categoriaId === undefined) throw new Error(`Categoría no encontrada: ${categoria}`);
    const creado = await prisma.producto.create({
      data: {
        categoriaId,
        nombre,
        descripcion,
        precioVenta,
        stockActual,
        stockMinimo: 5,
        imagenUrl: await objeto('producto', motivo),
        fechaVencimiento: meses ? diaAFecha(mesActual(meses, 15)) : null,
      },
    });
    productos.push({ tipo: 'PRODUCTO', id: creado.id, nombre, precio: creado.precioVenta, incluye: null });
  }

  // Cinco promociones vigentes: desde el día 1 de este mes hasta el fin del siguiente.
  const vigencia = { fechaInicio: diaAFecha(mesActual(0, 1)), fechaFin: diaAFecha(mesActual(2, 0)) };
  const promociones = new Map<string, PromoCargada>();
  const todos = [...servicios, ...paquetes, ...productos];
  const datosPromos: Array<[string, string, TipoDescuento, number, string]> = [
    ['20 % en baño', 'Consiente a tu peludo por menos.', 'PORCENTAJE', 20, 'Baño'],
    ['Peluquería a precio especial', 'Corte de temporada.', 'PRECIO_FIJO', 38000, 'Peluquería'],
    ['Spa de temporada', 'El día de spa completo a precio especial.', 'PRECIO_FIJO', 69900, 'Día de Spa Completo'],
    ['2x1 en pelotas', 'Lleva dos y paga una.', 'DOS_POR_UNO', 0, 'Pelota de caucho resistente'],
    ['15 % en shampoo hipoalergénico', 'Cuida su piel.', 'PORCENTAJE', 15, 'Shampoo hipoalergénico 500 ml'],
  ];
  for (const [nombre, descripcion, tipoDescuento, valor, objetivo] of datosPromos) {
    const item = todos.find((i) => i.nombre === objetivo);
    if (!item) throw new Error(`Ítem de promoción no encontrado: ${objetivo}`);
    const aplicaA: AplicaA = item.tipo;
    const promo = await prisma.promocion.create({
      data: { nombre, descripcion, tipoDescuento, valor, aplicaA, referenciaId: item.id, ...vigencia },
    });
    promociones.set(`${item.tipo}:${item.id}`, promo);
  }

  return { servicios, paquetes, productos, promociones };
}

// ---------------------------------------------------------------------------
async function cargarEquipo(): Promise<{ admin: number; equipo: number[] }> {
  const admin = await prisma.usuario.findFirstOrThrow({ where: { rol: { esSistema: true } } });
  const rol = await prisma.rol.findUniqueOrThrow({ where: { nombre: 'Recepcionista / Peluquero' } });
  const recepcion = await prisma.usuario.create({
    data: {
      nombreCompleto: RECEPCION.nombre,
      correo: RECEPCION.correo,
      passwordHash: await bcrypt.hash(RECEPCION.password, 12),
      rolId: rol.id,
    },
  });
  await cargarTrabajadores(prisma, () => PASSWORD_TRABAJADORES);
  const trabajadores = await prisma.perfilTrabajador.findMany({ orderBy: { id: 'asc' } });
  for (const [indice, trabajador] of trabajadores.entries()) {
    const fotoRuta = await guardarImagenDemo(
      CARPETA_IMAGENES_TRABAJADORES,
      `trabajador-${trabajador.id}`,
      ilustracionMascota(estiloMascota(indice % 2 ? 'gato' : 'perro', indice + 4), 'despues'),
    );
    await prisma.perfilTrabajador.update({ where: { id: trabajador.id }, data: { fotoRuta } });
  }
  return { admin: admin.id, equipo: [recepcion.id, ...trabajadores.map((t) => t.usuarioId)] };
}

async function main(): Promise<void> {
  exigirBaseDeDesarrollo();
  await vaciarTablas();
  const borrados =
    (await vaciarCarpeta(join(env.UPLOADS_DIR, 'publico'))) + (await vaciarCarpeta(join(env.UPLOADS_DIR, 'privado')));
  console.log(`Tablas vaciadas y ${borrados} archivos antiguos eliminados.`);
  ejecutarSeedBase();

  await configurarNegocio();
  const usuarios = await cargarEquipo();
  const catalogo = await cargarCatalogo();
  await cargarHistorial(prisma, catalogo, usuarios);
  await cargarContenido(prisma);
  await cargarGanadores(prisma);
  await cargarCitas(prisma);

  console.log(`
Demo cargada.

Acceso al panel
  Administrador   el correo y la contraseña de SEED_ADMIN_* en Backend/.env
  Recepcionista   ${RECEPCION.correo}  ${RECEPCION.password}
  Trabajadores    camila.estilista@demo.com / mateo.groomer@demo.com  ${PASSWORD_TRABAJADORES}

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
