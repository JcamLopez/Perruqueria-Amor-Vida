import type { MouseEvent, ReactNode } from 'react';
import { useEfecto3D } from '../../hooks/useEfecto3D';
import { cn } from '../../utils/cn';

interface TarjetaInteractivaProps {
  // Etiqueta del contenedor (li dentro de listas) y de la tarjeta visible.
  como?: 'div' | 'li';
  comoCapa?: 'div' | 'article';
  // Clases del contenedor (tamaño en la cuadrícula) y de la tarjeta visible (apariencia).
  className?: string;
  claseCapa?: string;
  onClick?: (evento: MouseEvent<HTMLElement>) => void;
  children: ReactNode;
}

// Tarjeta con inclinación 3D en escritorio y leve hundimiento al tocarla en móvil.
export function TarjetaInteractiva({
  como: Contenedor = 'div',
  comoCapa: Capa = 'div',
  className,
  claseCapa,
  onClick,
  children,
}: TarjetaInteractivaProps) {
  const efecto = useEfecto3D<HTMLElement>();
  return (
    <Contenedor ref={efecto} className={cn('tarjeta-3d', className)}>
      <Capa onClick={onClick} className={cn('tarjeta-3d-capa h-full', claseCapa)}>
        {children}
      </Capa>
    </Contenedor>
  );
}
