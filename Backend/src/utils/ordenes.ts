import { Prisma, type EstadoOrden, type TipoItemOrden } from '@prisma/client';

// Reglas puras de las órdenes de servicio (sin acceso a la base de datos).

const TRANSICIONES: Readonly<Record<EstadoOrden, readonly EstadoOrden[]>> = {
  PENDIENTE: ['EN_PROCESO', 'CANCELADO'],
  EN_PROCESO: ['FINALIZADO', 'CANCELADO'],
  FINALIZADO: [],
  CANCELADO: [],
};

const ESTADOS_EDITABLES: readonly EstadoOrden[] = ['PENDIENTE', 'EN_PROCESO'];

export function transicionesDesde(estado: EstadoOrden): EstadoOrden[] {
  return [...TRANSICIONES[estado]];
}

export function puedeTransicionar(desde: EstadoOrden, hacia: EstadoOrden): boolean {
  return TRANSICIONES[desde].includes(hacia);
}

export function esEditable(estado: EstadoOrden): boolean {
  return ESTADOS_EDITABLES.includes(estado);
}

export interface LineaRevisable {
  tipo: TipoItemOrden;
  id: number;
  nombre: string;
  // Servicios que trae un paquete (vacío para un servicio suelto).
  servicios: ReadonlyArray<{ id: number; nombre: string }>;
}

// Regla de negocio: nada de lo que trae un paquete se cobra dos veces en la misma orden.
export function detectarCobrosDuplicados(lineas: readonly LineaRevisable[]): string[] {
  const problemas: string[] = [];
  const vistos = new Set<string>();
  // Servicio → paquete de la orden que ya lo incluye.
  const cubiertos = new Map<number, string>();

  for (const linea of lineas) {
    const clave = `${linea.tipo}:${linea.id}`;
    if (vistos.has(clave)) {
      problemas.push(`«${linea.nombre}» está repetido: usa la cantidad en una sola línea`);
      continue;
    }
    vistos.add(clave);
    if (linea.tipo !== 'PAQUETE') continue;
    for (const servicio of linea.servicios) {
      const otro = cubiertos.get(servicio.id);
      if (otro) {
        problemas.push(`Los paquetes «${otro}» y «${linea.nombre}» incluyen ambos el servicio «${servicio.nombre}»`);
      } else {
        cubiertos.set(servicio.id, linea.nombre);
      }
    }
  }

  for (const linea of lineas) {
    const paquete = linea.tipo === 'SERVICIO' ? cubiertos.get(linea.id) : undefined;
    if (paquete) {
      problemas.push(`El servicio «${linea.nombre}» ya está incluido en el paquete «${paquete}»`);
    }
  }
  return problemas;
}

export interface ServicioIncluido {
  id: number;
  nombre: string;
}

function esServicioIncluido(valor: unknown): valor is ServicioIncluido {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    'id' in valor &&
    typeof valor.id === 'number' &&
    'nombre' in valor &&
    typeof valor.nombre === 'string'
  );
}

// Lee la foto de servicios de un paquete guardada en la línea (JSON en la columna `incluye`).
export function leerIncluidos(texto: string | null): ServicioIncluido[] {
  if (!texto) return [];
  const datos: unknown = JSON.parse(texto);
  return Array.isArray(datos) ? datos.filter(esServicioIncluido) : [];
}

export interface LineaMonetaria {
  precioAplicado: Prisma.Decimal;
  cantidad: number;
  descuentoAplicado: Prisma.Decimal;
}

export function calcularLinea(linea: LineaMonetaria) {
  const subtotal = linea.precioAplicado.times(linea.cantidad);
  return { subtotal, descuento: linea.descuentoAplicado, total: subtotal.minus(linea.descuentoAplicado) };
}

export function calcularTotales(lineas: readonly LineaMonetaria[]) {
  const cero = new Prisma.Decimal(0);
  return lineas.map(calcularLinea).reduce(
    (acumulado, linea) => ({
      subtotal: acumulado.subtotal.plus(linea.subtotal),
      descuento: acumulado.descuento.plus(linea.descuento),
      total: acumulado.total.plus(linea.total),
    }),
    { subtotal: cero, descuento: cero, total: cero },
  );
}

// Colombia no tiene horario de verano: el día de negocio empieza siempre a las 00:00 -05:00.
export function inicioDeDiaNegocio(dia: string): Date {
  return new Date(`${dia}T00:00:00.000-05:00`);
}

export function finDeDiaNegocio(dia: string): Date {
  return new Date(`${dia}T23:59:59.999-05:00`);
}
