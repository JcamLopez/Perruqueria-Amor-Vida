import { CalendarDays, Gift, Trophy } from 'lucide-react';
import { urlArchivoPublico } from '../../config/env';
import { useAnimacionEntrada } from '../../hooks/useAnimacionEntrada';
import type { GanadorPublico } from '../../types/ganadores.types';
import { formatearFechaCalendario } from '../../utils/fechas';
import { INSIGNIA_GANADOR } from '../../utils/ganadores';
import { Seccion } from './Seccion';
import { TarjetaInteractiva } from './TarjetaInteractiva';

function TarjetaGanador({ ganador }: { ganador: GanadorPublico }) {
  const { nombreGanador, nombreMascota } = ganador;
  return (
    <TarjetaInteractiva
      como="li"
      comoCapa="article"
      className="min-w-0"
      claseCapa="flex flex-col rounded-tarjeta border border-acento-200 bg-superficie shadow-suave"
    >
      <div className="relieve relative">
        <div className="relieve-imagen aspect-[4/3] overflow-hidden rounded-t-[calc(var(--radius-tarjeta)-1px)] bg-marca-50">
          {ganador.imagenUrl ? (
            <img
              src={urlArchivoPublico(ganador.imagenUrl)}
              alt={
                nombreMascota
                  ? `${nombreMascota}, mascota de ${nombreGanador}, con su premio`
                  : `${nombreGanador} con su premio`
              }
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-3 text-marca-700">
              <span className="flex size-16 items-center justify-center rounded-full bg-superficie shadow-suave">
                <Trophy aria-hidden className="size-8" strokeWidth={1.75} />
              </span>
              <span aria-hidden className="costura w-16" />
            </div>
          )}
        </div>
        <p className="relieve-insignia absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-marca-700 px-3 py-1 text-xs font-bold text-white shadow-suave">
          <Trophy aria-hidden className="size-3.5" />
          {INSIGNIA_GANADOR[ganador.categoriaPeriodo]}
        </p>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        {ganador.etiquetaPeriodo && <p className="text-xs font-semibold text-marca-700">{ganador.etiquetaPeriodo}</p>}
        <h3 className="text-xl leading-snug font-bold break-words text-texto">
          {nombreMascota ? `${nombreGanador} y ${nombreMascota}` : nombreGanador}
        </h3>
        <p className="flex items-start gap-2 text-sm font-semibold text-texto">
          <Gift aria-hidden className="mt-0.5 size-4 shrink-0 text-marca-700" />
          <span className="min-w-0 break-words">{ganador.premio}</span>
        </p>
        {ganador.mensaje && <p className="text-sm break-words text-texto-suave">{ganador.mensaje}</p>}
        <p className="mt-auto flex items-center gap-1.5 border-t border-borde pt-3 text-xs text-texto-suave">
          <CalendarDays aria-hidden className="size-3.5" />
          <span className="sr-only">Premio entregado el </span>
          <time dateTime={ganador.fechaEntrega}>{formatearFechaCalendario(ganador.fechaEntrega)}</time>
        </p>
      </div>
    </TarjetaInteractiva>
  );
}

export function GanadoresPublicos({ ganadores }: { ganadores: GanadorPublico[] }) {
  const revelar = useAnimacionEntrada<HTMLUListElement>();
  if (ganadores.length === 0) return null;
  return (
    <Seccion
      id="ganadores"
      antetitulo="Club de premios"
      titulo="Nuestros ganadores"
      descripcion="Clientes y peludos que ya se llevaron su premio."
      fondo="rosado"
    >
      <ul ref={revelar} data-revelar-grupo className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {ganadores.map((ganador) => (
          <TarjetaGanador key={ganador.id} ganador={ganador} />
        ))}
      </ul>
    </Seccion>
  );
}
