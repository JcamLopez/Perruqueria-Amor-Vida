import type { ReactNode } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import type { ItemPublico } from '../../types/publico.types';
import { formatearCOP } from '../../utils/moneda';

interface TarjetaItemProps {
  item: ItemPublico;
  // Texto alternativo de la foto, descriptivo para buscadores y lectores de pantalla.
  alt: string;
  etiquetas?: ReactNode;
  children?: ReactNode;
}

export function TarjetaItem({ item, alt, etiquetas, children }: TarjetaItemProps) {
  const rebajado = item.promocion?.precioPromocional ?? null;
  return (
    <Card className="flex h-full min-w-0 flex-col overflow-hidden">
      {item.imagenUrl && (
        <img src={item.imagenUrl} alt={alt} loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover" />
      )}
      <article className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-base font-bold text-texto">{item.nombre}</h3>
        {item.descripcion && <p className="text-sm text-texto-suave">{item.descripcion}</p>}
        {children}
        <div className="mt-auto flex flex-col gap-1 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            {item.promocion && <Badge tono="acento">{item.promocion.nombre}</Badge>}
            {etiquetas}
          </div>
          <p className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
            <span className="text-xl font-bold text-marca-700">{formatearCOP(rebajado ?? item.precio)}</span>
            {rebajado !== null && (
              <s className="text-sm text-texto-suave">
                <span className="sr-only">Precio anterior: </span>
                {formatearCOP(item.precio)}
              </s>
            )}
          </p>
        </div>
      </article>
    </Card>
  );
}
