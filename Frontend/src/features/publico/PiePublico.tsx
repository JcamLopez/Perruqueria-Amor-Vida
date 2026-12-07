import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { EnlaceSeccion } from './EncabezadoPublico';

interface PiePublicoProps {
  nombre: string;
  enlaces: EnlaceSeccion[];
  sesionIniciada: boolean;
}

export function PiePublico({ nombre, enlaces, sesionIniciada }: PiePublicoProps) {
  return (
    <footer className="border-t border-borde bg-superficie pt-12 pb-28 sm:pb-12">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="flex max-w-xs flex-col gap-4">
          <img src="/Logo.jpeg" alt={`Logo de ${nombre}`} width={739} height={249} loading="lazy" className="h-12 w-auto self-start" />
          <span aria-hidden className="costura w-20" />
          <p className="text-sm text-texto-suave">Peluquería, spa y tienda para perros y gatos.</p>
        </div>
        <nav aria-label="Enlaces del pie de página">
          <ul className="grid grid-cols-2 gap-x-10 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-6">
            {enlaces.map((enlace) => (
              <li key={enlace.href}>
                <a href={enlace.href} className="text-sm font-medium text-texto hover:text-marca-700">
                  {enlace.texto}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="mx-auto mt-10 flex w-full max-w-6xl flex-col gap-3 border-t border-borde px-4 pt-6 text-sm text-texto-suave sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="flex items-center gap-1.5">
          © {new Date().getFullYear()} {nombre}. Hecho con
          <Heart aria-hidden className="size-4 fill-acento-500 text-acento-500" />
          <span className="sr-only">amor</span>
        </p>
        <Link to={sesionIniciada ? '/panel' : '/login'} rel="nofollow" className="hover:text-marca-700">
          {sesionIniciada ? 'Ir al panel' : 'Acceso del equipo'}
        </Link>
      </div>
    </footer>
  );
}
