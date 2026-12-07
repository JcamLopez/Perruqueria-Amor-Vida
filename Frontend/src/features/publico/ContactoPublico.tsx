import { Clock, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Negocio } from '../../types/negocio.types';
import { Seccion } from './Seccion';

function Dato({ icono, titulo, children }: { icono: ReactNode; titulo: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 gap-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-marca-50 text-marca-700">
        {icono}
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="text-base font-bold text-texto">{titulo}</h3>
        <div className="text-base break-words text-texto-suave">{children}</div>
      </div>
    </div>
  );
}

export function ContactoPublico({ negocio, whatsapp }: { negocio: Negocio; whatsapp: string | null }) {
  const ubicacion = [negocio.direccion, negocio.barrio, negocio.ciudad].filter(Boolean).join(', ');
  const hayDatos = ubicacion || negocio.horarios || negocio.telefono || whatsapp || negocio.urlGoogleMaps;
  if (!hayDatos) return null;

  return (
    <Seccion id="ubicacion" antetitulo="Te esperamos" titulo="Contacto, horarios y ubicación" fondo="crema">
      <div className="grid gap-6 rounded-modal border border-borde bg-superficie p-5 shadow-suave sm:p-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12">
        <div className="grid gap-7 sm:grid-cols-2">
          {ubicacion && (
            <Dato icono={<MapPin aria-hidden className="size-5" />} titulo="Dirección">
              <address className="not-italic">{ubicacion}</address>
            </Dato>
          )}
          {negocio.horarios && (
            <Dato icono={<Clock aria-hidden className="size-5" />} titulo="Horarios">
              <p className="whitespace-pre-line">{negocio.horarios}</p>
            </Dato>
          )}
          {negocio.telefono && (
            <Dato icono={<Phone aria-hidden className="size-5" />} titulo="Teléfono">
              <a
                href={`tel:${negocio.telefono.replace(/[^\d+]/g, '')}`}
                className="font-semibold text-marca-700 hover:underline"
              >
                {negocio.telefono}
              </a>
            </Dato>
          )}
        </div>

        <div className="flex flex-col justify-center gap-3 rounded-tarjeta bg-crema p-5 sm:p-6">
          <p className="text-lg font-bold text-texto">¿Agendamos la próxima visita?</p>
          <p className="text-sm text-texto-suave">Escríbenos y te respondemos lo antes posible.</p>
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
              data-whatsapp-visible
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full whitespace-nowrap bg-marca-700 px-6 text-base font-semibold text-white transition-colors hover:bg-marca-800"
            >
              <MessageCircle aria-hidden className="size-5" />
              Escribir por WhatsApp
            </a>
          )}
          {negocio.urlGoogleMaps && (
            <a
              href={negocio.urlGoogleMaps}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full whitespace-nowrap border border-marca-100 bg-superficie px-6 text-base font-semibold text-marca-700 transition-colors hover:border-marca-700 hover:bg-marca-50"
            >
              <Navigation aria-hidden className="size-5" />
              Cómo llegar
            </a>
          )}
        </div>
      </div>
    </Seccion>
  );
}
