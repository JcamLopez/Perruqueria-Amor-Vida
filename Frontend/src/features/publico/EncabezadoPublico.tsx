import { CalendarPlus, Lock, Menu, MessageCircle, X } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';
import { EnlaceNavegacion } from './EnlaceNavegacion';

export interface EnlaceSeccion {
  href: string;
  texto: string;
  // No cabe en la barra de escritorio: solo menú móvil y pie de página.
  soloMenu?: boolean;
}

interface EncabezadoPublicoProps {
  nombre: string;
  enlaces: EnlaceSeccion[];
  whatsapp: string | null;
  // Muestra el botón "Agendar" (hay servicios o paquetes para pedir en línea).
  agendar: boolean;
  sesionIniciada: boolean;
}

// Barra superior fija con efecto vidrio; en móvil, menú desplegable.
export function EncabezadoPublico({ nombre, enlaces, whatsapp, agendar, sesionIniciada }: EncabezadoPublicoProps) {
  const idMenu = useId();
  const [abierto, setAbierto] = useState(false);
  const [desplazado, setDesplazado] = useState(false);

  useEffect(() => {
    const alDesplazar = () => setDesplazado(window.scrollY > 8);
    alDesplazar();
    window.addEventListener('scroll', alDesplazar, { passive: true });
    return () => window.removeEventListener('scroll', alDesplazar);
  }, []);

  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') setAbierto(false);
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [abierto]);

  const enlaceSesion = (
    <Link
      to={sesionIniciada ? '/panel' : '/login'}
      rel="nofollow"
      className="text-sm font-medium whitespace-nowrap text-texto-suave transition-colors hover:text-marca-700"
    >
      {sesionIniciada ? 'Ir al panel' : 'Iniciar sesión'}
    </Link>
  );

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b bg-superficie/95 backdrop-blur-md transition-[border-color,box-shadow] duration-300',
        desplazado || abierto ? 'border-borde shadow-suave' : 'border-transparent',
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <a href="#inicio" className="shrink-0 rounded-control" onClick={() => setAbierto(false)}>
          <img src="/Logo.jpeg" alt={`Logo de ${nombre}`} width={739} height={249} className="h-10 w-auto [clip-path:inset(0_4%)] sm:h-11" />
        </a>

        <nav aria-label="Secciones de la página" className="hidden xl:block">
          <ul className="flex items-center gap-1">
            {enlaces.filter((enlace) => !enlace.soloMenu).map((enlace) => (
              <li key={enlace.href}>
                <EnlaceNavegacion
                  href={enlace.href}
                  className="rounded-full px-2.5 py-2 text-sm font-semibold whitespace-nowrap text-texto transition-colors hover:bg-marca-50 hover:text-marca-700"
                >
                  {enlace.texto}
                </EnlaceNavegacion>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2 sm:gap-4">
          {agendar && (
            <Link
              to="/agendar"
              className="hidden h-10 items-center gap-2 rounded-full bg-marca-700 px-4 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-marca-800 sm:inline-flex"
            >
              <CalendarPlus aria-hidden className="size-4" />
              Agendar
            </Link>
          )}
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
              data-whatsapp-visible
              aria-label="Escribir por WhatsApp"
              title="Escribir por WhatsApp"
              className={cn(
                'inline-flex h-10 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors',
                // En tableta y escritorio su lugar lo ocupa el candado; queda el botón flotante.
                // Con "Agendar" como acción principal, WhatsApp queda como ícono.
                agendar
                  ? 'w-10 border border-marca-100 text-marca-700 hover:border-marca-700 hover:bg-marca-50 sm:hidden'
                  : 'bg-marca-700 px-3 text-white hover:bg-marca-800 sm:px-4',
              )}
            >
              <MessageCircle aria-hidden className="size-4" />
              {!agendar && <span className="hidden sm:inline">WhatsApp</span>}
            </a>
          )}
          <Link
            to="/login"
            rel="nofollow"
            title="Iniciar sesión"
            aria-label="Iniciar sesión"
            className="hidden size-10 items-center justify-center rounded-full border border-marca-100 text-marca-700 transition-colors hover:border-marca-700 hover:bg-marca-50 sm:inline-flex"
          >
            <Lock aria-hidden className="size-4" />
          </Link>
          <button
            type="button"
            aria-expanded={abierto}
            aria-controls={idMenu}
            aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setAbierto((valor) => !valor)}
            className="inline-flex size-10 items-center justify-center rounded-full text-texto transition-colors hover:bg-marca-50 xl:hidden"
          >
            {abierto ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
          </button>
        </div>
      </div>

      {abierto && (
        <nav
          id={idMenu}
          aria-label="Secciones de la página"
          className="motion-safe:animate-aparecer border-t border-borde bg-superficie xl:hidden"
        >
          <ul className="mx-auto flex max-w-6xl flex-col px-4 py-3 sm:px-6">
            {agendar && (
              <li className="pb-2 sm:hidden">
                <Link
                  to="/agendar"
                  onClick={() => setAbierto(false)}
                  className="flex h-12 items-center gap-2 rounded-control bg-marca-700 px-3 text-base font-semibold text-white hover:bg-marca-800"
                >
                  <CalendarPlus aria-hidden className="size-5" />
                  Agendar cita
                </Link>
              </li>
            )}
            {enlaces.map((enlace) => (
              <li key={enlace.href}>
                <EnlaceNavegacion
                  href={enlace.href}
                  onClick={() => setAbierto(false)}
                  className="flex h-12 items-center rounded-control px-3 text-base font-semibold text-texto hover:bg-marca-50 hover:text-marca-700"
                >
                  {enlace.texto}
                </EnlaceNavegacion>
              </li>
            ))}
            <li className="mt-2 border-t border-borde px-3 pt-4 pb-2 sm:hidden">{enlaceSesion}</li>
          </ul>
        </nav>
      )}
    </header>
  );
}
