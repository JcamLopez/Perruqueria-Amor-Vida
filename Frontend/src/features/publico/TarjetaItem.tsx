import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ItemPublico } from '../../types/publico.types';
import { cn } from '../../utils/cn';
import { formatearCOP } from '../../utils/moneda';

interface TarjetaItemProps {
  item: ItemPublico;
  // Texto alternativo de la foto, descriptivo para buscadores y lectores de pantalla.
  alt: string;
  // Ícono del respaldo cuando el ítem no tiene foto.
  iconoRespaldo: LucideIcon;
  // Insignias sobre la imagen (ej. disponibilidad).
  insignias?: ReactNode;
  // Detalle bajo la descripción (ej. servicios incluidos).
  children?: ReactNode;
  // Acción al pie (ej. apartar por WhatsApp).
  accion?: ReactNode;
  // Atenúa la tarjeta (ej. producto agotado).
  atenuada?: boolean;
  className?: string;
}

export function TarjetaItem({
  item,
  alt,
  iconoRespaldo: Icono,
  insignias,
  children,
  accion,
  atenuada = false,
  className,
}: TarjetaItemProps) {
  const rebajado = item.promocion?.precioPromocional ?? null;
  return (
    <article
      className={cn(
        'group flex h-full min-w-0 flex-col overflow-hidden rounded-tarjeta border border-borde bg-superficie shadow-suave transition duration-300 motion-safe:hover:-translate-y-1 hover:border-marca-100 hover:shadow-lg hover:shadow-marca-700/10',
        className,
      )}
    >
      <div
        className={cn(
          'relative overflow-hidden bg-marca-50',
          // Sin foto, en móvil el respaldo es más bajo para no alargar la página.
          item.imagenUrl ? 'aspect-[4/3]' : 'aspect-[16/7] sm:aspect-[4/3]',
        )}
      >
        {item.imagenUrl ? (
          <img
            src={item.imagenUrl}
            alt={alt}
            loading="lazy"
            decoding="async"
            className={cn(
              'size-full object-cover transition duration-500 motion-safe:group-hover:scale-105',
              atenuada && 'opacity-60 grayscale',
            )}
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-3 text-marca-700">
            <span className="flex size-14 items-center justify-center rounded-full bg-superficie shadow-suave sm:size-16">
              <Icono aria-hidden className="size-7" strokeWidth={1.75} />
            </span>
            <span aria-hidden className="costura w-16" />
          </div>
        )}
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          {item.promocion && (
            <span className="pulso-insignia inline-block rounded-full bg-superficie px-3 py-1 text-xs font-bold text-marca-700 shadow-suave">
              {item.promocion.nombre}
            </span>
          )}
          {insignias}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="text-lg leading-snug font-bold text-texto">{item.nombre}</h3>
        {item.descripcion && <p className="text-sm text-texto-suave">{item.descripcion}</p>}
        {children}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
          <p className="flex flex-col tabular-nums">
            {rebajado !== null && (
              <s className="text-sm text-texto-suave">
                <span className="sr-only">Precio anterior: </span>
                {formatearCOP(item.precio)}
              </s>
            )}
            <span className="text-2xl font-extrabold text-marca-700">
              {rebajado !== null && <span className="sr-only">Precio con promoción: </span>}
              {formatearCOP(rebajado ?? item.precio)}
            </span>
          </p>
          {accion}
        </div>
      </div>
    </article>
  );
}
