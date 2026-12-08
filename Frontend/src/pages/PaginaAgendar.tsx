import { ArrowLeft, MessageCircle } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EstadoConsulta } from '../components/EstadoConsulta';
import { AgendarCita } from '../features/publico/AgendarCita';
import { MetaPublica } from '../features/publico/MetaPublica';
import { MENSAJE_AGENDAR, NOMBRE_POR_DEFECTO } from '../features/publico/textosPublicos';
import { useCatalogoPublico } from '../hooks/usePublico';
import { extraerMensajeError } from '../services/api';
import type { SeleccionAgendar } from '../utils/citas';
import { enlaceWhatsapp } from '../utils/whatsapp';

const DESCRIPCION =
  'Agenda en línea el baño o la peluquería de tu perro o gato: elige el servicio y el día, y te confirmamos por WhatsApp.';

function leerSeleccion(parametros: URLSearchParams): SeleccionAgendar | null {
  const paquete = Number(parametros.get('paquete'));
  if (Number.isInteger(paquete) && paquete > 0) return { tipo: 'PAQUETE', id: paquete };
  const servicio = Number(parametros.get('servicio'));
  return Number.isInteger(servicio) && servicio > 0 ? { tipo: 'SERVICIO', id: servicio } : null;
}

function subirAlInicio(): void {
  window.scrollTo({ top: 0 });
}

export function PaginaAgendar() {
  const [parametros] = useSearchParams();
  const consulta = useCatalogoPublico();
  const catalogo = consulta.data;
  const negocio = catalogo?.negocio;
  const nombre = negocio?.nombreComercial ?? NOMBRE_POR_DEFECTO;
  const numero = negocio?.whatsapp ?? null;
  const whatsapp = numero ? enlaceWhatsapp(numero, MENSAJE_AGENDAR) : null;
  const hayAgenda = (catalogo?.servicios.length ?? 0) + (catalogo?.paquetes.length ?? 0) > 0;

  // Al llegar desde la portada se conserva su desplazamiento: se empieza arriba.
  useEffect(subirAlInicio, []);

  return (
    <div className="min-h-dvh bg-acento-50">
      <MetaPublica
        negocio={negocio}
        servicios={catalogo?.servicios ?? []}
        pagina={{ titulo: 'Agenda tu cita', descripcion: DESCRIPCION, ruta: '/agendar' }}
      />
      <header className="sticky top-0 z-40 border-b border-borde bg-superficie">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" onClick={subirAlInicio} className="shrink-0 rounded-control">
            <img src="/Logo.jpeg" alt={`Logo de ${nombre}, ir al inicio`} width={739} height={249} className="h-10 w-auto [clip-path:inset(0_4%)] sm:h-11" />
          </Link>
          <div className="flex items-center gap-2 sm:gap-4">
            <Link
              to="/"
              onClick={subirAlInicio}
              className="inline-flex h-10 items-center gap-1.5 text-sm font-semibold whitespace-nowrap text-marca-700 hover:underline"
            >
              <ArrowLeft aria-hidden className="size-4" />
              Volver al inicio
            </Link>
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                aria-label="Escribir por WhatsApp"
                className="inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-full bg-marca-700 text-sm font-semibold text-white transition-colors hover:bg-marca-800 sm:px-4"
              >
                <MessageCircle aria-hidden className="size-4" />
                <span className="hidden sm:inline">WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8 flex max-w-2xl flex-col gap-3">
          <p className="flex items-center gap-3 text-sm font-semibold text-marca-700">
            <span aria-hidden className="costura w-10" />
            Sin filas ni llamadas
          </p>
          <h1 className="text-3xl leading-tight font-extrabold text-texto sm:text-4xl">Agenda tu cita</h1>
          <p className="text-base text-texto-suave">
            Envía tu solicitud con el servicio y el día. Te confirmamos por WhatsApp.
          </p>
        </div>

        <EstadoConsulta
          cargando={consulta.isPending}
          error={!catalogo && consulta.isError ? extraerMensajeError(consulta.error) : null}
          vacio={Boolean(catalogo) && !hayAgenda}
          textoCargando="Cargando nuestros servicios"
          mensajeVacio={
            <>
              Por ahora no podemos agendar en línea.{' '}
              {whatsapp ? (
                <a href={whatsapp} target="_blank" rel="noreferrer" className="font-semibold text-marca-700 underline">
                  Escríbenos por WhatsApp
                </a>
              ) : (
                'Vuelve pronto.'
              )}
            </>
          }
          onReintentar={() => void consulta.refetch()}
        >
          {catalogo && (
            <AgendarCita
              // Otra preselección en la URL reinicia el formulario.
              key={parametros.toString()}
              servicios={catalogo.servicios}
              paquetes={catalogo.paquetes}
              whatsapp={numero}
              horaLimiteHoy={negocio?.horaLimiteReservaHoy ?? null}
              seleccion={leerSeleccion(parametros)}
            />
          )}
        </EstadoConsulta>
      </main>
    </div>
  );
}
