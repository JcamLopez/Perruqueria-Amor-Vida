import { CalendarPlus, Check, Gift, Scissors } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ItemPublico, PaquetePublico } from '../../types/publico.types';
import { useAnimacionEntrada } from '../../hooks/useAnimacionEntrada';
import type { SeleccionAgendar } from '../../utils/citas';
import { Seccion } from './Seccion';
import { TarjetaItem } from './TarjetaItem';

function BotonAgendar({ seleccion, nombre }: { seleccion: SeleccionAgendar; nombre: string }) {
  return (
    <Link
      to={`/agendar?${seleccion.tipo === 'PAQUETE' ? 'paquete' : 'servicio'}=${seleccion.id}`}
      aria-label={`Agendar ${nombre}`}
      className="inline-flex h-10 items-center gap-2 rounded-full border border-marca-100 bg-superficie px-4 text-sm font-semibold text-marca-700 transition-colors hover:border-marca-700 hover:bg-marca-50"
    >
      <CalendarPlus aria-hidden className="size-4" />
      Agendar
    </Link>
  );
}

export function ServiciosPublicos({ servicios }: { servicios: ItemPublico[] }) {
  const revelar = useAnimacionEntrada<HTMLDivElement>();
  if (servicios.length === 0) return null;
  return (
    <Seccion
      id="servicios"
      antetitulo="Lo que hacemos"
      titulo="Servicios para tu mascota"
      descripcion="Cuidado profesional y paciente para que tu peludo se vea y se sienta increíble."
      fondo="crema"
    >
      <div ref={revelar} data-revelar-grupo className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {servicios.map((servicio) => (
          <TarjetaItem
            key={servicio.id}
            item={servicio}
            alt={`Servicio de ${servicio.nombre} para mascotas`}
            iconoRespaldo={Scissors}
            accion={<BotonAgendar seleccion={{ tipo: 'SERVICIO', id: servicio.id }} nombre={servicio.nombre} />}
          />
        ))}
      </div>
    </Seccion>
  );
}

export function PaquetesPublicos({ paquetes }: { paquetes: PaquetePublico[] }) {
  const revelar = useAnimacionEntrada<HTMLDivElement>();
  if (paquetes.length === 0) return null;
  return (
    <Seccion
      id="paquetes"
      antetitulo="Más mimos, mejor precio"
      titulo="Paquetes"
      descripcion="Combina varios servicios en una sola visita."
      fondo="crema"
    >
      <div ref={revelar} data-revelar-grupo className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {paquetes.map((paquete) => (
          <TarjetaItem
            key={paquete.id}
            item={paquete}
            alt={`Paquete ${paquete.nombre} para mascotas`}
            iconoRespaldo={Gift}
            accion={<BotonAgendar seleccion={{ tipo: 'PAQUETE', id: paquete.id }} nombre={paquete.nombre} />}
          >
            {paquete.servicios.length > 0 && (
              <div className="mt-1 flex flex-col gap-2">
                <p className="text-xs font-semibold text-texto-suave">Incluye</p>
                <ul className="flex flex-col gap-1.5">
                  {paquete.servicios.map((nombre) => (
                    <li key={nombre} className="flex items-center gap-2 text-sm text-texto">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-marca-50 text-marca-700">
                        <Check aria-hidden className="size-3" strokeWidth={3} />
                      </span>
                      {nombre}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </TarjetaItem>
        ))}
      </div>
    </Seccion>
  );
}
