import { ArrowLeft, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export function subirAlInicio(): void {
  window.scrollTo({ top: 0 });
}

// Cabecera de las vistas públicas propias (/agendar, /adopcion): logo, volver y WhatsApp.
export function CabeceraVolver({ nombre, whatsapp }: { nombre: string; whatsapp: string | null }) {
  return (
    <header className="sticky top-0 z-40 border-b border-borde bg-superficie">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/" onClick={subirAlInicio} className="shrink-0 rounded-control">
          <img src="/Logo.jpeg" alt={`Logo de ${nombre}, ir al inicio`} width={739} height={249} className="h-10 w-auto [clip-path:inset(0_4%)] sm:h-11" />
        </Link>
        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            to="/"
            onClick={subirAlInicio}
            className="inline-flex h-10 items-center gap-1.5 text-sm font-semibold whitespace-nowrap text-marca-700 hover:underline"
          >
            <ArrowLeft aria-hidden className="size-4" />
            Volver al inicio
          </Link>
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
              aria-label="Escribir por WhatsApp"
              className="inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-full bg-marca-700 text-sm font-semibold text-white transition-colors hover:bg-marca-800 sm:px-4"
            >
              <MessageCircle aria-hidden className="size-4" />
              <span className="hidden sm:inline">WhatsApp</span>
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
