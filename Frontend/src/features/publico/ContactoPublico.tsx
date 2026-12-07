import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { ReactNode } from 'react';
import { clasesBoton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import type { Negocio } from '../../types/negocio.types';
import { enlaceWhatsapp, MENSAJE_WHATSAPP } from '../../utils/whatsapp';
import { Seccion } from './Seccion';

function Dato({ icono, titulo, children }: { icono: ReactNode; titulo: string; children: ReactNode }) {
  return (
    <Card className="flex min-w-0 flex-col gap-2 p-4">
      <h3 className="flex items-center gap-2 text-base font-bold text-texto">
        {icono}
        {titulo}
      </h3>
      <div className="text-sm break-words text-texto">{children}</div>
    </Card>
  );
}

export function ContactoPublico({ negocio }: { negocio: Negocio }) {
  const ubicacion = [negocio.direccion, negocio.barrio, negocio.ciudad].filter(Boolean).join(', ');
  const hayDatos = ubicacion || negocio.horarios || negocio.telefono || negocio.whatsapp || negocio.urlGoogleMaps;
  if (!hayDatos) return null;

  return (
    <Seccion id="contacto" titulo="Contacto y ubicación" className="border-t border-borde bg-superficie">
      <div className="grid gap-4 md:grid-cols-3">
        {(ubicacion || negocio.urlGoogleMaps) && (
          <Dato icono={<MapPin aria-hidden className="size-4 text-marca-700" />} titulo="Dónde estamos">
            {ubicacion && <address className="not-italic">{ubicacion}</address>}
            {negocio.urlGoogleMaps && (
              <a
                href={negocio.urlGoogleMaps}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block font-semibold text-marca-700 hover:underline"
              >
                Ver en Google Maps
              </a>
            )}
          </Dato>
        )}
        {negocio.horarios && (
          <Dato icono={<Clock aria-hidden className="size-4 text-marca-700" />} titulo="Horarios">
            <p className="whitespace-pre-line">{negocio.horarios}</p>
          </Dato>
        )}
        {(negocio.whatsapp || negocio.telefono) && (
          <Dato icono={<Phone aria-hidden className="size-4 text-marca-700" />} titulo="Escríbenos o llámanos">
            {negocio.telefono && (
              <p>
                <a
                  href={`tel:${negocio.telefono.replace(/[^\d+]/g, '')}`}
                  className="font-semibold text-marca-700 hover:underline"
                >
                  {negocio.telefono}
                </a>
              </p>
            )}
            {negocio.whatsapp && (
              <a
                href={enlaceWhatsapp(negocio.whatsapp, MENSAJE_WHATSAPP)}
                target="_blank"
                rel="noreferrer"
                className={clasesBoton('primario', 'md', 'mt-2')}
              >
                <MessageCircle aria-hidden className="size-4" />
                Escribir por WhatsApp
              </a>
            )}
          </Dato>
        )}
      </div>
    </Seccion>
  );
}
