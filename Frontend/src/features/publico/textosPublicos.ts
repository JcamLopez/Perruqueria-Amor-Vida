import type { EstadoProgreso } from '../../types/fidelizacion.types';
import type { Disponibilidad, ProgresoPublico, PromocionPublica } from '../../types/publico.types';
import { formatearFechaCalendario } from '../../utils/fechas';
import { formatearCOP } from '../../utils/moneda';

export const NOMBRE_POR_DEFECTO = 'Perruquería Amor y Vida';

export const ETIQUETAS_DISPONIBILIDAD: Readonly<Record<Disponibilidad, string>> = {
  DISPONIBLE: 'Disponible',
  ULTIMAS_UNIDADES: 'Últimas unidades',
  AGOTADO: 'Agotado',
};

export const MENSAJES_ESTADO: Readonly<Record<EstadoProgreso, string>> = {
  EN_PROGRESO: 'En progreso',
  META_ALCANZADA: '¡Meta alcanzada! Reclama tu premio en tienda',
  REDIMIDO: 'Premio ya reclamado en este periodo',
};

// Frase de ánimo según qué tan cerca está el cliente de su premio.
export function mensajeMotivador(progreso: ProgresoPublico): string {
  if (progreso.estado === 'META_ALCANZADA') return 'Pasa por la tienda y te lo entregamos con mucho cariño.';
  if (progreso.estado === 'REDIMIDO') return 'Ya disfrutaste este premio. ¡Gracias por consentir a tu mascota con nosotros!';
  if (progreso.porcentaje >= 75) return '¡Ya casi! Estás muy cerca de tu premio.';
  if (progreso.porcentaje >= 40) return '¡Vas muy bien! Sigue así.';
  return 'Cada visita suma para tu próximo premio.';
}

export function beneficioPromocion(promocion: Pick<PromocionPublica, 'tipoDescuento' | 'valor'>): string {
  if (promocion.tipoDescuento === 'DOS_POR_UNO') return '2x1';
  if (promocion.tipoDescuento === 'PORCENTAJE') return `−${(promocion.valor ?? 0).toLocaleString('es-CO')} %`;
  return `Precio especial ${formatearCOP(promocion.valor ?? 0)}`;
}

const cantidad = (progreso: ProgresoPublico, valor: number) =>
  progreso.tipoMeta === 'MONTO' ? formatearCOP(valor) : String(valor);

export function textoAvancePublico(progreso: ProgresoPublico): string {
  const unidad = progreso.tipoMeta === 'MONTO' ? '' : progreso.meta === 1 ? ' compra' : ' compras';
  return `Llevas ${cantidad(progreso, progreso.acumulado)} de ${cantidad(progreso, progreso.meta)}${unidad}`;
}

export function textoFaltantePublico(progreso: ProgresoPublico): string {
  if (progreso.tipoMeta === 'MONTO') return `Te faltan ${formatearCOP(progreso.faltante)}`;
  return progreso.faltante === 1 ? 'Te falta 1 compra' : `Te faltan ${progreso.faltante} compras`;
}

export function textoPeriodoPublico(progreso: ProgresoPublico): string {
  const desde = formatearFechaCalendario(progreso.periodoDesde);
  if (!progreso.periodoHasta) return `Acumulas desde el ${desde}, sin vencimiento`;
  if (progreso.periodoDesde === progreso.periodoHasta) return `Válido hoy, ${desde}`;
  return `Del ${desde} al ${formatearFechaCalendario(progreso.periodoHasta)}`;
}

// Mensaje precargado para apartar un producto (o preguntar cuándo vuelve) por WhatsApp.
export function mensajeProducto(nombre: string, disponibilidad: Disponibilidad): string {
  return disponibilidad === 'AGOTADO'
    ? `Hola, ¿cuándo vuelve a llegar el producto "${nombre}"?`
    : `Hola, quiero apartar el producto "${nombre}".`;
}

export const MENSAJE_AGENDAR = 'Hola, quiero agendar una cita para mi mascota.';
