import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CREDITOS } from '../../config/creditos';
import type { EnlaceSeccion } from './EncabezadoPublico';
import { EnlaceNavegacion } from './EnlaceNavegacion';
import { RedesSociales, type RedesNegocio } from './RedesSociales';

interface PiePublicoProps {
  nombre: string;
  enlaces: EnlaceSeccion[];
  sesionIniciada: boolean;
  redes: RedesNegocio | undefined;
}

export function PiePublico({ nombre, enlaces, sesionIniciada, redes }: PiePublicoProps) {
  return (
    <footer className="border-t border-borde bg-superficie pt-12 pb-28 sm:pb-12">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="flex max-w-xs flex-col gap-4">
          <img src="/Logo.jpeg" alt={`Logo de ${nombre}`} width={739} height={249} loading="lazy" className="h-12 w-auto self-start" />
          <span aria-hidden className="costura w-20" />
          <p className="text-sm text-texto-suave">Peluquería, spa y tienda para perros y gatos.</p>
          {redes && <RedesSociales redes={redes} nombre={nombre} />}
        </div>
        <nav aria-label="Enlaces del pie de página">
          <ul className="grid grid-cols-2 gap-x-10 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-6">
            {enlaces.map((enlace) => (
              <li key={enlace.href}>
                <EnlaceNavegacion href={enlace.href} className="text-sm font-medium text-texto hover:text-marca-700">
                  {enlace.texto}
                </EnlaceNavegacion>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="mx-auto mt-10 flex w-full max-w-6xl flex-col gap-3 border-t border-borde px-4 pt-6 text-sm text-texto-suave sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          © {new Date().getFullYear()} {nombre}. Hecho con{' '}
          <Heart aria-hidden className="inline-block size-4 fill-acento-500 align-[-3px] text-acento-500" />
          <span className="sr-only">amor</span>
        </p>
        <Link to={sesionIniciada ? '/panel' : '/login'} rel="nofollow" className="hover:text-marca-700">
          {sesionIniciada ? 'Ir al panel' : 'Acceso del equipo'}
        </Link>
      </div>
      {/* Firma del desarrollador: discreta, sin competir con la marca. */}
      <div className="mx-auto mt-6 w-full max-w-6xl px-4 sm:px-6">
        <p className="flex flex-col items-center gap-x-2 gap-y-1 text-center text-xs text-texto-suave sm:flex-row sm:flex-wrap sm:justify-start sm:text-left">
          <span>
            Desarrollado por{' '}
            <a
              href={CREDITOS.whatsapp}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="font-medium text-texto-suave underline-offset-2 hover:text-marca-700 hover:underline"
            >
              {CREDITOS.nombre}
            </a>
          </span>
          <span aria-hidden className="hidden sm:inline">·</span>
          <a href={CREDITOS.telefono} className="tabular-nums underline-offset-2 hover:text-marca-700 hover:underline">
            Cel. {CREDITOS.celular}
          </a>
          {CREDITOS.enlace && (
            <>
              <span aria-hidden className="hidden sm:inline">·</span>
              <a
                href={CREDITOS.enlace}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="underline-offset-2 hover:text-marca-700 hover:underline"
              >
                Ver portafolio
              </a>
            </>
          )}
        </p>
      </div>
    </footer>
  );
}
