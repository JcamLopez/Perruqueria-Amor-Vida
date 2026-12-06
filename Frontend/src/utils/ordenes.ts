import type { CatalogoOrden, ServicioIncluido, TipoItemOrden } from '../types/ordenes.types';

// Lo necesario para mostrar una línea: sale del catálogo o de lo ya registrado en la orden.
export interface ItemConocido {
  nombre: string;
  precio: number;
  servicios: ServicioIncluido[];
}

export const claveItem = (tipo: TipoItemOrden, id: number): string => `${tipo}:${id}`;

// Anticipa en pantalla la regla de cobros duplicados; el Backend es quien la hace cumplir.
export function motivoBloqueo(
  candidato: ItemConocido & { tipo: TipoItemOrden; id: number },
  lineas: ReadonlyArray<ItemConocido & { tipo: TipoItemOrden; id: number }>,
): string | null {
  if (lineas.some((linea) => linea.tipo === candidato.tipo && linea.id === candidato.id)) {
    return 'Ya está en la orden';
  }
  const paquetes = lineas.filter((linea) => linea.tipo === 'PAQUETE');
  if (candidato.tipo === 'SERVICIO') {
    const paquete = paquetes.find((p) => p.servicios.some((servicio) => servicio.id === candidato.id));
    return paquete ? `Ya incluido en «${paquete.nombre}»` : null;
  }
  for (const servicio of candidato.servicios) {
    if (lineas.some((linea) => linea.tipo === 'SERVICIO' && linea.id === servicio.id)) {
      return `Primero quita «${servicio.nombre}»: este paquete ya lo incluye`;
    }
    const otro = paquetes.find((p) => p.servicios.some((incluido) => incluido.id === servicio.id));
    if (otro) return `Repite «${servicio.nombre}», incluido en «${otro.nombre}»`;
  }
  return null;
}

type PromocionCatalogo = CatalogoOrden['promociones'][number];

export function promocionesPara(promociones: PromocionCatalogo[], tipo: TipoItemOrden, id: number): PromocionCatalogo[] {
  return promociones.filter((p) => p.aplicaA === 'GENERAL' || (p.aplicaA === tipo && p.referenciaId === id));
}
