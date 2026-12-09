import { MessageCircle, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { urlArchivoPublico } from '../../config/env';
import type { Disponibilidad, ProductoPublico } from '../../types/publico.types';
import { cn } from '../../utils/cn';
import { formatearCOP } from '../../utils/moneda';
import { enlaceWhatsapp } from '../../utils/whatsapp';
import { ETIQUETAS_DISPONIBILIDAD, mensajeProducto } from './textosPublicos';

const ESTILOS_DISPONIBILIDAD: Readonly<Record<Disponibilidad, { insignia: string; punto: string }>> = {
  DISPONIBLE: { insignia: 'text-exito', punto: 'bg-exito' },
  ULTIMAS_UNIDADES: { insignia: 'text-marca-700', punto: 'bg-acento-500' },
  AGOTADO: { insignia: 'text-texto-suave', punto: 'bg-texto-suave/50' },
};

export function InsigniaDisponibilidad({ disponibilidad }: { disponibilidad: Disponibilidad }) {
  const estilo = ESTILOS_DISPONIBILIDAD[disponibilidad];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full bg-superficie px-3 py-1 text-xs font-semibold shadow-suave',
        estilo.insignia,
      )}
    >
      <span aria-hidden className={cn('size-1.5 rounded-full', estilo.punto)} />
      {ETIQUETAS_DISPONIBILIDAD[disponibilidad]}
    </span>
  );
}

interface VistaRapidaProductoProps {
  producto: ProductoPublico | null;
  // Número de WhatsApp normalizado del negocio, o null si no está configurado.
  whatsapp: string | null;
  onCerrar: () => void;
}

export function VistaRapidaProducto({ producto, whatsapp, onCerrar }: VistaRapidaProductoProps) {
  // Si la foto no carga se muestra el respaldo; con otra URL se vuelve a intentar.
  const [fotoFallida, setFotoFallida] = useState<string | null>(null);
  if (!producto) return null;
  const foto = producto.imagenUrl ? urlArchivoPublico(producto.imagenUrl) : null;
  const fotoVisible = foto !== fotoFallida ? foto : null;
  const agotado = producto.disponibilidad === 'AGOTADO';
  const rebajado = producto.promocion?.precioPromocional ?? null;
  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={producto.nombre}
      descripcion={producto.categoria}
      pie={
        whatsapp ? (
          <a
            href={enlaceWhatsapp(whatsapp, mensajeProducto(producto.nombre, producto.disponibilidad))}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-marca-700 px-6 text-base font-semibold text-white transition-colors hover:bg-marca-800"
          >
            <MessageCircle aria-hidden className="size-5" />
            {agotado ? 'Preguntar cuándo llega' : 'Apartar por WhatsApp'}
          </a>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-4">
        <div className="aspect-[4/3] w-full shrink-0 overflow-hidden rounded-tarjeta border border-borde bg-crema">
          {fotoVisible ? (
            <img
              src={fotoVisible}
              onError={() => setFotoFallida(fotoVisible)}
              alt={`${producto.nombre}, producto de ${producto.categoria}`}
              className={cn('size-full object-contain', agotado && 'opacity-60 grayscale')}
            />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-3 text-marca-700">
              <span className="flex size-20 items-center justify-center rounded-full bg-superficie shadow-suave">
                <ShoppingBag aria-hidden className="size-9" strokeWidth={1.75} />
              </span>
              <span aria-hidden className="costura w-20" />
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <InsigniaDisponibilidad disponibilidad={producto.disponibilidad} />
          {producto.promocion && (
            <span className="rounded-full border border-marca-100 bg-marca-50 px-3 py-1 text-xs font-bold text-marca-700">
              {producto.promocion.nombre}
            </span>
          )}
        </div>
        {producto.descripcion && <p className="text-base text-texto">{producto.descripcion}</p>}
        <p className="flex flex-wrap items-baseline gap-3 tabular-nums">
          <span className="text-3xl font-extrabold text-marca-700">
            {rebajado !== null && <span className="sr-only">Precio con promoción: </span>}
            {formatearCOP(rebajado ?? producto.precio)}
          </span>
          {rebajado !== null && (
            <s className="text-base text-texto-suave">
              <span className="sr-only">Precio anterior: </span>
              {formatearCOP(producto.precio)}
            </s>
          )}
        </p>
      </div>
    </Modal>
  );
}
