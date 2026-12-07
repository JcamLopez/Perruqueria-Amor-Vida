import { CalendarDays, Gift, Tag } from 'lucide-react';
import type { CampanaPublica, PromocionPublica } from '../../types/publico.types';
import { useAnimacionEntrada } from '../../hooks/useAnimacionEntrada';
import { formatearFechaCalendario } from '../../utils/fechas';
import { textoMeta, textoVigenciaCampana } from '../fidelizacion/textosFidelizacion';
import { Seccion } from './Seccion';
import { TarjetaInteractiva } from './TarjetaInteractiva';
import { beneficioPromocion } from './textosPublicos';

interface OfertasPublicasProps {
  promociones: PromocionPublica[];
  campanas: CampanaPublica[];
}

// En móvil la franja se desliza en horizontal; en escritorio es una cuadrícula.
const CLASES_FRANJA =
  '-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 [scrollbar-width:thin] sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3';
const CLASES_ELEMENTO = 'w-[82%] shrink-0 snap-start sm:w-[60%] md:w-auto';
const CLASES_TARJETA = 'flex flex-col gap-3 rounded-tarjeta border p-6';

export function OfertasPublicas({ promociones, campanas }: OfertasPublicasProps) {
  const revelar = useAnimacionEntrada<HTMLUListElement>();
  if (promociones.length === 0 && campanas.length === 0) return null;
  return (
    <Seccion
      id="promociones"
      antetitulo="Vigentes hoy"
      titulo="Promociones y premios"
      descripcion="Aprovecha los descuentos de la temporada y súmate a nuestros programas de premios."
    >
      <ul ref={revelar} data-revelar-grupo className={CLASES_FRANJA}>
        {promociones.map((promocion) => (
          <TarjetaInteractiva
            key={`promocion-${promocion.id}`}
            como="li"
            className={CLASES_ELEMENTO}
            claseCapa={`${CLASES_TARJETA} border-acento-200 bg-superficie`}
          >
            <div className="relieve-insignia flex items-center justify-between gap-3">
              <span className="pulso-insignia inline-flex items-center gap-1.5 rounded-full bg-marca-700 px-3 py-1 text-sm font-bold text-white">
                <Tag aria-hidden className="size-3.5" />
                {beneficioPromocion(promocion)}
              </span>
              <span aria-hidden className="size-2 rounded-full bg-acento-500" />
            </div>
            <h3 className="text-xl leading-snug font-bold text-texto">{promocion.nombre}</h3>
            {promocion.descripcion && <p className="text-sm text-texto-suave">{promocion.descripcion}</p>}
            <p className="text-sm font-medium text-texto">
              {promocion.itemNombre ? `Aplica a: ${promocion.itemNombre}` : 'Aplica a todo el negocio'}
            </p>
            <p className="mt-auto flex items-center gap-1.5 border-t border-borde pt-3 text-xs text-texto-suave">
              <CalendarDays aria-hidden className="size-3.5" />
              {promocion.fechaFin ? `Hasta el ${formatearFechaCalendario(promocion.fechaFin)}` : 'Por tiempo limitado'}
            </p>
          </TarjetaInteractiva>
        ))}
        {campanas.map((campana) => (
          <TarjetaInteractiva
            key={`campana-${campana.id}`}
            como="li"
            className={CLASES_ELEMENTO}
            claseCapa={`${CLASES_TARJETA} border-marca-100 bg-marca-50`}
          >
            <span className="relieve-insignia inline-flex w-fit items-center gap-1.5 rounded-full bg-superficie px-3 py-1 text-sm font-bold text-marca-700">
              <Gift aria-hidden className="size-3.5" />
              Programa de premios
            </span>
            <h3 className="text-xl leading-snug font-bold text-texto">{campana.titulo}</h3>
            <p className="text-sm text-texto-suave">{campana.descripcion}</p>
            <p className="text-sm text-texto">
              {textoMeta(campana)} y recibe: <span className="font-semibold">{campana.recompensa}</span>
            </p>
            <p className="mt-auto flex items-center gap-1.5 border-t border-marca-100 pt-3 text-xs text-texto-suave">
              <CalendarDays aria-hidden className="size-3.5" />
              {textoVigenciaCampana(campana)}
            </p>
          </TarjetaInteractiva>
        ))}
      </ul>
    </Seccion>
  );
}
