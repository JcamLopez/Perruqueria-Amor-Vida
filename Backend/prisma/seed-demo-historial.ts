// Historial operativo de la demo: 85 propietarios, 115 mascotas, 110 órdenes y 120 ventas
// repartidos en los últimos 12 meses. Los datos son ficticios y se repiten igual en cada ejecución.
import { writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import {
  Prisma,
  type EstadoOrden,
  type MetodoPago,
  type PrismaClient,
  type TemperamentoMascota,
  type TipoDescuento,
  type TipoItemVenta,
} from '@prisma/client';
import { CARPETA_CONSENTIMIENTOS, CARPETA_FOTOS_MASCOTAS, CARPETA_FOTOS_VISITAS } from '../src/config/multer.js';
import { inicioDeDiaNegocio } from '../src/utils/ordenes.js';
import { calcularDescuento, diaAFecha, diaDeNegocio, textoPromocion } from '../src/utils/promociones.js';
import { estiloMascota, guardarImagenDemo, ilustracionMascota } from './seed-demo-imagenes.js';

// ---------------------------------------------------------------------------
// Fechas (relativas al día en que se ejecuta, hora de Colombia)
// ---------------------------------------------------------------------------
const AHORA = new Date();
export const HOY = diaDeNegocio(AHORA);
const [ANIO = 0, MES = 0, DIA = 0] = HOY.split('-').map(Number);

export const diaCalendario = (anio: number, mes: number, dia: number) =>
  new Date(Date.UTC(anio, mes - 1, dia)).toISOString().slice(0, 10);
export const mesActual = (desplazamiento: number, dia: number) => diaCalendario(ANIO, MES + desplazamiento, dia);

// Instante a una hora del negocio; lo de hoy nunca queda en el futuro.
function instante(dia: string, hora: number): Date {
  const fecha = new Date(inicioDeDiaNegocio(dia).getTime() + hora * 3_600_000);
  if (fecha <= AHORA) return fecha;
  const transcurrido = AHORA.getTime() - inicioDeDiaNegocio(HOY).getTime();
  return new Date(inicioDeDiaNegocio(HOY).getTime() + transcurrido * (hora / 24));
}
// "Hace n días" sin salirse del mes actual (las metas de fidelización son mensuales).
const esteMes = (haceDias: number, hora: number) => instante(diaCalendario(ANIO, MES, Math.max(1, DIA - haceDias)), hora);
const mesesAtras = (meses: number, dia: number, hora: number) => instante(diaCalendario(ANIO, MES - meses, dia), hora);

// Aleatorio con semilla: mismos datos en cada ejecución.
let semilla = 20261208;
function azar(): number {
  semilla = (semilla + 0x6d2b79f5) | 0;
  let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const entero = (maximo: number) => Math.floor(azar() * maximo);
function uno<T>(lista: readonly T[]): T {
  const elegido = lista[entero(lista.length)];
  if (elegido === undefined) throw new Error('Lista vacía');
  return elegido;
}

// ---------------------------------------------------------------------------
// Ventas y órdenes
// ---------------------------------------------------------------------------
export interface ItemCatalogo {
  tipo: TipoItemVenta;
  id: number;
  nombre: string;
  precio: Prisma.Decimal;
  incluye: string | null;
}

export interface PromoCargada {
  id: number;
  nombre: string;
  tipoDescuento: TipoDescuento;
  valor: Prisma.Decimal;
}

export interface Catalogo {
  servicios: ItemCatalogo[];
  paquetes: ItemCatalogo[];
  productos: ItemCatalogo[];
  // Promoción por "TIPO:id".
  promociones: Map<string, PromoCargada>;
}

interface Linea {
  item: ItemCatalogo;
  cantidad?: number;
  promo?: PromoCargada;
}

function calcularLinea({ item, cantidad = 1, promo }: Linea) {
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

const METODOS: MetodoPago[] = ['EFECTIVO', 'EFECTIVO', 'TRANSFERENCIA', 'TARJETA'];

interface DatosVenta {
  fecha: Date;
  usuarioId: number;
  propietarioId: number | null;
  mascotaId?: number;
  lineas: Linea[];
}

function crearVenta(prisma: PrismaClient, { fecha, usuarioId, propietarioId, mascotaId, lineas }: DatosVenta) {
  const calculadas = lineas.map((linea) => ({ linea, ...calcularLinea(linea) }));
  const sumar = (valores: Prisma.Decimal[]) => valores.reduce((a, b) => a.plus(b), new Prisma.Decimal(0));
  return prisma.venta.create({
    data: {
      fechaVenta: fecha,
      usuarioId,
      propietarioId,
      metodoPago: uno(METODOS),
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
  estado: EstadoOrden;
  lineas: Linea[];
  observaciones?: string | null;
  ventaId?: number;
}

function crearOrden(prisma: PrismaClient, { fecha, usuarioId, mascotaId, estado, lineas, observaciones, ventaId }: DatosOrden) {
  return prisma.ordenServicio.create({
    data: {
      fechaAtencion: fecha,
      usuarioId,
      mascotaId,
      estado,
      observaciones: observaciones ?? null,
      ventaId: ventaId ?? null,
      detalles: {
        create: lineas.map((linea) => {
          const calculada = calcularLinea(linea);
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

// ---------------------------------------------------------------------------
// Propietarios y mascotas
// ---------------------------------------------------------------------------
const NOMBRES = ['Ana', 'Luis', 'Paola', 'Jorge', 'Natalia', 'Andrés', 'Carolina', 'Sebastián', 'Manuela', 'David', 'Sara', 'Esteban', 'Juliana', 'Camilo', 'Verónica', 'Ricardo', 'Alejandra', 'Tomás', 'Gloria', 'Hernán'];
const APELLIDOS = ['Gómez', 'Restrepo', 'Álvarez', 'Cardona', 'Mejía', 'Ospina', 'Quintero', 'Zuluaga', 'Franco', 'Betancur', 'Osorio', 'Giraldo', 'Montoya', 'Arango', 'Duque', 'Jaramillo', 'Rendón'];
const PERROS = ['Firulais', 'Bruno', 'Kira', 'Thor', 'Luna', 'Zeus', 'Frida', 'Pancho', 'Lola', 'Rex', 'Dobby', 'Maya', 'Tango', 'Nina', 'Apolo', 'Bimba'];
const GATOS = ['Michi', 'Salem', 'Olivia', 'Félix', 'Mía', 'Oreo', 'Pelusa', 'Tigre', 'Cleo', 'Garfield'];
const RAZAS_PERRO = ['Criollo', 'French Poodle', 'Schnauzer', 'Shih Tzu', 'Golden Retriever', 'Labrador', 'Pug', 'Beagle', 'Yorkshire', 'Pinscher', 'Husky'];
const RAZAS_GATO = ['Criollo', 'Persa', 'Siamés', 'Angora', 'Maine Coon'];

interface Cliente {
  id: number;
  mascotas: Array<{ id: number; nombre: string; especie: 'PERRO' | 'GATO'; temperamento: TemperamentoMascota }>;
}

// Los tres primeros son los del consultor público de premios.
const FIJOS: Array<[string, string]> = [
  ['100001', 'Laura Martínez Ríos'],
  ['100002', 'Carlos Arango Vélez'],
  ['100003', 'Diana Salazar Ochoa'],
];

// PDF mínimo válido para el consentimiento de prueba.
function pdfDemo(texto: string): Buffer {
  const flujo = `BT /F1 18 Tf 60 740 Td (${texto}) Tj ET`;
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${flujo.length} >>\nstream\n${flujo}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const posiciones = objetos.map((objeto, i) => {
    const posicion = pdf.length;
    pdf += `${i + 1} 0 obj\n${objeto}\nendobj\n`;
    return String(posicion).padStart(10, '0');
  });
  const inicio = pdf.length;
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${posiciones.map((p) => `${p} 00000 n \n`).join('')}`;
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${inicio}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}

async function cargarClientes(prisma: PrismaClient): Promise<Cliente[]> {
  const clientes: Cliente[] = [];
  for (let i = 0; i < 85; i += 1) {
    const [documento, nombreCompleto] = FIJOS[i] ?? [
      String(1_017_200_000 + i * 137),
      `${NOMBRES[i % NOMBRES.length]} ${APELLIDOS[(i * 3) % APELLIDOS.length]} ${APELLIDOS[(i * 7 + 5) % APELLIDOS.length]}`,
    ];
    const alias = nombreCompleto.split(' ')[0]?.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const creado = await prisma.propietario.create({
      data: {
        documento,
        nombreCompleto,
        telefono: `300 ${String(100 + i)} ${String(1000 + i * 31).slice(-4)}`,
        direccion: `Calle ${30 + (i % 20)} # ${65 + (i % 18)}-${10 + (i % 80)}`,
        correo: `${alias}${i}@ejemplo.com`,
        creadoEn: mesesAtras(11 - (i % 12), 1, 9),
      },
    });
    clientes.push({ id: creado.id, mascotas: [] });
  }

  // 115 mascotas: una por propietario y 30 segundas mascotas.
  for (let i = 0; i < 115; i += 1) {
    const cliente = clientes[i < 85 ? i : (i - 85) * 2 + 1];
    if (!cliente) throw new Error('Propietario no encontrado');
    const especie = i % 3 === 1 ? 'GATO' : 'PERRO';
    const temperamento: TemperamentoMascota = i % 9 === 4 ? 'BRAVO' : i % 5 === 2 ? 'NERVIOSO' : 'DOCIL';
    const nombre = especie === 'PERRO' ? uno(PERROS) : uno(GATOS);
    const creada = await prisma.mascota.create({
      data: {
        propietarioId: cliente.id,
        nombre,
        especie,
        raza: especie === 'PERRO' ? uno(RAZAS_PERRO) : uno(RAZAS_GATO),
        fechaNacimiento: diaAFecha(diaCalendario(ANIO - 1 - entero(9), 1 + entero(12), 1 + entero(27))),
        temperamento,
        esBravo: temperamento === 'BRAVO',
        descripcion:
          temperamento === 'BRAVO' ? 'Puede morder: usar bozal.' : temperamento === 'NERVIOSO' ? 'Necesita paciencia con el secador.' : 'Tranquilo y sociable.',
      },
    });
    cliente.mascotas.push({ id: creada.id, nombre, especie, temperamento });

    // Algunas con foto de perfil y consentimiento (archivos privados).
    if (i % 4 === 0) {
      const fotoRuta = await guardarImagenDemo(
        CARPETA_FOTOS_MASCOTAS,
        `mascota-${creada.id}`,
        ilustracionMascota(estiloMascota(especie === 'PERRO' ? 'perro' : 'gato', i), 'despues'),
      );
      await prisma.mascota.update({ where: { id: creada.id }, data: { fotoRuta, fotoActualizadaEn: AHORA } });
    }
    if (i % 5 === 0) {
      await mkdir(CARPETA_CONSENTIMIENTOS, { recursive: true });
      const consentimientoRuta = `mascota-${creada.id}-demo.pdf`;
      await writeFile(join(CARPETA_CONSENTIMIENTOS, consentimientoRuta), pdfDemo('Consentimiento informado de prueba'));
      await prisma.mascota.update({ where: { id: creada.id }, data: { consentimientoRuta, consentimientoFecha: AHORA } });
    }
  }
  return clientes;
}

// ---------------------------------------------------------------------------
// Historial
// ---------------------------------------------------------------------------
export async function cargarHistorial(
  prisma: PrismaClient,
  catalogo: Catalogo,
  usuarios: { admin: number; equipo: number[] },
): Promise<void> {
  const clientes = await cargarClientes(prisma);
  const porNombre = (nombre: string) => {
    const item = [...catalogo.servicios, ...catalogo.paquetes, ...catalogo.productos].find((i) => i.nombre === nombre);
    if (!item) throw new Error(`Ítem no encontrado: ${nombre}`);
    return item;
  };
  const conFoto: Array<{ id: number; especie: 'PERRO' | 'GATO' }> = [];

  const visita = async (fecha: Date, cliente: Cliente, lineas: Linea[], productos: Linea[] = []) => {
    const mascota = uno(cliente.mascotas);
    const usuarioId = uno(usuarios.equipo);
    const venta = await crearVenta(prisma, {
      fecha,
      usuarioId,
      propietarioId: cliente.id,
      mascotaId: mascota.id,
      lineas: [...lineas, ...productos],
    });
    const orden = await crearOrden(prisma, {
      fecha,
      usuarioId,
      mascotaId: mascota.id,
      estado: 'FINALIZADO',
      lineas,
      observaciones: mascota.temperamento === 'BRAVO' ? 'Se usó bozal.' : null,
      ventaId: venta.id,
    });
    conFoto.push({ id: orden.id, especie: mascota.especie });
  };
  const compra = (fecha: Date, cliente: Cliente | null, lineas: Linea[]) =>
    crearVenta(prisma, { fecha, usuarioId: uno(usuarios.equipo), propietarioId: cliente?.id ?? null, lineas });

  // --- Fidelización del mes (9 visitas y 2 compras) ---
  const [laura, carlos, diana] = clientes;
  if (!laura || !carlos || !diana) throw new Error('Faltan los clientes de fidelización');
  const linea = (nombre: string): Linea[] => [{ item: porNombre(nombre) }];
  // 100001: $60.000 en 3 compras (75 % de ambas metas).
  await visita(esteMes(5, 10), laura, linea('Baño'));
  await visita(esteMes(3, 11), laura, linea('Corte de uñas'));
  await visita(esteMes(0, 9), laura, linea('Limpieza de oídos'));
  // 100002: meta alcanzada (4 compras, $108.000).
  await visita(esteMes(6, 9), carlos, linea('Peluquería'));
  await visita(esteMes(4, 15), carlos, linea('Corte de uñas'));
  await visita(esteMes(2, 10), carlos, linea('Baño'));
  await compra(esteMes(0, 11), carlos, linea('Mordedor en forma de hueso'));
  // 100003: meta alcanzada y premios ya entregados.
  await visita(esteMes(6, 11), diana, linea('Baño medicado'));
  await visita(esteMes(5, 16), diana, linea('Peluquería'));
  await visita(esteMes(3, 9), diana, linea('Limpieza de oídos'));
  await compra(esteMes(1, 17), diana, linea('Desparasitante oral 10 kg'));

  // --- 109 ventas más (79 con orden y 30 solo de productos) ---
  // Hoy, ayer, este mes y los 11 meses anteriores.
  const fechas: Array<{ fecha: Date; vigentePromo: boolean }> = [
    ...Array.from({ length: 8 }, (_, i) => ({ fecha: esteMes(0, 8 + i), vigentePromo: true })),
    ...Array.from({ length: 6 }, (_, i) => ({ fecha: esteMes(1, 9 + i), vigentePromo: true })),
    ...Array.from({ length: 12 }, (_, i) => ({ fecha: esteMes(2 + (i % 6), 9 + (i % 8)), vigentePromo: true })),
    ...Array.from({ length: 83 }, (_, i) => ({ fecha: mesesAtras(1 + (i % 11), 2 + ((i * 5) % 26), 9 + (i % 8)), vigentePromo: false })),
  ];
  const conPromo = (item: ItemCatalogo, vigente: boolean, cantidad = 1): Linea => ({
    item,
    cantidad,
    promo: vigente && azar() < 0.6 ? catalogo.promociones.get(`${item.tipo}:${item.id}`) : undefined,
  });
  for (const [i, { fecha, vigentePromo }] of fechas.entries()) {
    // Los clientes de fidelización no reciben más compras este mes: sus estados deben quedar exactos.
    const cliente = uno(vigentePromo ? clientes.slice(3) : clientes);
    const producto = conPromo(uno(catalogo.productos), vigentePromo, 1 + entero(2));
    // Reparte 79 visitas entre las 109 fechas.
    if (Math.floor(((i + 1) * 79) / 109) > Math.floor((i * 79) / 109)) {
      const item = azar() < 0.25 ? uno(catalogo.paquetes) : uno(catalogo.servicios);
      await visita(fecha, cliente, [conPromo(item, vigentePromo)], azar() < 0.25 ? [producto] : []);
    } else {
      await compra(fecha, azar() < 0.35 ? null : cliente, [producto]);
    }
  }

  // --- 22 órdenes abiertas o por cobrar ---
  const abiertas: Array<[EstadoOrden, number, number]> = [
    ['PENDIENTE', 9, 0],
    ['EN_PROCESO', 8, 0],
    ['FINALIZADO', 5, 1],
  ];
  for (const [estado, cantidad, haceDias] of abiertas) {
    for (let i = 0; i < cantidad; i += 1) {
      const cliente = uno(clientes.slice(3));
      const mascota = uno(cliente.mascotas);
      const orden = await crearOrden(prisma, {
        fecha: esteMes(i % (haceDias + 1), 9 + i),
        usuarioId: uno(usuarios.equipo),
        mascotaId: mascota.id,
        estado,
        lineas: [conPromo(uno(catalogo.servicios), true)],
        observaciones:
          mascota.temperamento === 'BRAVO' ? 'Cuidado: es bravo.' : estado === 'FINALIZADO' ? 'Pendiente de pago.' : null,
      });
      if (estado === 'EN_PROCESO') conFoto.push({ id: orden.id, especie: mascota.especie });
    }
  }

  // --- Fotos de visita (privadas) en una de cada tres ---
  for (const [i, orden] of conFoto.entries()) {
    if (i % 3 !== 0) continue;
    const fotoRuta = await guardarImagenDemo(
      CARPETA_FOTOS_VISITAS,
      `orden-${orden.id}`,
      ilustracionMascota(estiloMascota(orden.especie === 'PERRO' ? 'perro' : 'gato', i), 'despues'),
    );
    await prisma.ordenServicio.update({ where: { id: orden.id }, data: { fotoRuta, fotoActualizadaEn: AHORA } });
  }

  // --- Campañas y premios entregados ---
  const campana = (data: Prisma.CampanaFidelizacionCreateInput) => prisma.campanaFidelizacion.create({ data });
  const monto = await campana({
    titulo: 'Cliente consentido del mes',
    descripcion: 'Acumula compras y servicios durante el mes.',
    tipoMeta: 'MONTO',
    valorMeta: 80000,
    periodicidad: 'MES',
    recompensaDescripcion: 'Shampoo gratis',
  });
  const visitas = await campana({
    titulo: 'Cuatro visitas, un mimo',
    descripcion: 'Completa 4 visitas o compras en el mes.',
    tipoMeta: 'CANTIDAD_COMPRAS',
    valorMeta: 4,
    periodicidad: 'MES',
    recompensaDescripcion: 'Corte de uñas gratis',
  });
  await campana({
    titulo: 'Historial de fidelidad (interna)',
    descripcion: 'Seguimiento interno de clientes de largo plazo.',
    tipoMeta: 'MONTO',
    valorMeta: 500000,
    periodicidad: 'HISTORICO',
    recompensaDescripcion: 'Detalle de aniversario',
    visiblePublico: false,
  });
  for (const { id } of [monto, visitas]) {
    await prisma.redencionFidelizacion.create({
      data: { campanaId: id, propietarioId: diana.id, periodoClave: HOY.slice(0, 7), entregadoPorId: usuarios.admin },
    });
  }
}
