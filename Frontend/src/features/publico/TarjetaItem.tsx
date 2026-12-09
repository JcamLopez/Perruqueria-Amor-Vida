import type { LucideIcon } from 'lucide-react';
import { useState, type MouseEvent, type ReactNode } from 'react';
import { urlArchivoPublico } from '../../config/env';
import type { ItemPublico } from '../../types/publico.types';
import { cn } from '../../utils/cn';
import { formatearCOP } from '../../utils/moneda';
import { TarjetaInteractiva } from './TarjetaInteractiva';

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
  // Abre el detalle al hacer clic en la tarjeta (fuera de sus enlaces).
  onAbrir?: () => void;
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
  onAbrir,
}: TarjetaItemProps) {
  const rebajado = item.promocion?.precioPromocional ?? null;
  // Si la foto no carga se muestra el respaldo; con otra URL se vuelve a intentar.
  const [fotoFallida, setFotoFallida] = useState<string | null>(null);
  const foto = item.imagenUrl ? urlArchivoPublico(item.imagenUrl) : null;
  const fotoVisible = foto !== fotoFallida ? foto : null;
  const abrirDesdeTarjeta = (evento: MouseEvent<HTMLElement>) => {
    // Los enlaces y botones internos conservan su propia acción.
    if (evento.target instanceof Element && evento.target.closest('a, button')) return;
    onAbrir?.();
  };
  return (
    <TarjetaInteractiva
      comoCapa="article"
      className={cn('h-full min-w-0', className)}
      claseCapa={cn(
        'group flex min-w-0 flex-col rounded-tarjeta border border-borde bg-superficie shadow-suave hover:border-marca-100',
        onAbrir && 'cursor-pointer',
      )}
      onClick={onAbrir ? abrirDesdeTarjeta : undefined}
    >
      <div className="relieve relative">
        <div
          className={cn(
            'relieve-imagen overflow-hidden rounded-t-[calc(var(--radius-tarjeta)-1px)] bg-marca-50',
            // Sin foto, en móvil el respaldo es más bajo para no alargar la página.
            fotoVisible ? 'aspect-[4/3]' : 'aspect-[16/7] sm:aspect-[4/3]',
          )}
        >
          {fotoVisible ? (
            <img
              src={fotoVisible}
              alt={alt}
              onError={() => setFotoFallida(fotoVisible)}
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
        </div>
        <div className="relieve-insignia absolute top-3 left-3 flex flex-wrap gap-2">
          {item.promocion && (
            <span className="pulso-insignia inline-block rounded-full bg-superficie px-3 py-1 text-xs font-bold text-marca-700 shadow-suave">
              {item.promocion.nombre}
            </span>
          )}
          {insignias}
        </div>
      </div>

      <div className="relieve flex flex-1 flex-col gap-2 p-5">
        <h3 className="text-lg leading-snug font-bold text-texto">
          {onAbrir ? (
            <button type="button" onClick={onAbrir} aria-haspopup="dialog" className="text-left hover:text-marca-700">
              {item.nombre}
            </button>
          ) : (
            item.nombre
          )}
        </h3>
        {item.descripcion && <p className="text-sm text-texto-suave">{item.descripcion}</p>}
        {children}
        <div className="relieve mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
          <p className="relieve-precio flex flex-col tabular-nums">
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
    </TarjetaInteractiva>
  );
}
