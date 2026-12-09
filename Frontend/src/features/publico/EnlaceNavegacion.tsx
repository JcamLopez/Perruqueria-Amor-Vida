import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { subirAlInicio } from './CabeceraVolver';

interface EnlaceNavegacionProps {
  // "#seccion" de la portada o "/ruta" propia.
  href: string;
  className: string;
  onClick?: () => void;
  children: ReactNode;
}

export function EnlaceNavegacion({ href, className, onClick, children }: EnlaceNavegacionProps) {
  if (!href.startsWith('/')) {
    return (
      <a href={href} className={className} onClick={onClick}>
        {children}
      </a>
    );
  }
  return (
    <Link
      to={href}
      className={className}
      onClick={() => {
        onClick?.();
        subirAlInicio();
      }}
    >
      {children}
    </Link>
  );
}
