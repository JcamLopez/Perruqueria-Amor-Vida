import { ArrowRight, HeartHandshake } from 'lucide-react';
import { Link } from 'react-router-dom';
import { subirAlInicio } from './CabeceraVolver';

// Invitación compacta de la portada hacia /adopcion; no se muestra sin animales disponibles.
export function FranjaAdopcion({ cantidad }: { cantidad: number }) {
  if (cantidad === 0) return null;
  return (
    <section id="adopcion" aria-labelledby="adopcion-titulo" className="scroll-mt-16 bg-acento-50 py-10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-superficie text-marca-700 shadow-suave">
            <HeartHandshake aria-hidden className="size-7" />
          </span>
          <div>
            <h2 id="adopcion-titulo" className="text-2xl font-extrabold text-texto">
              Buscan un hogar
            </h2>
            <p className="text-base text-texto-suave">
              {cantidad === 1 ? 'Hay 1 peludo esperando' : `Hay ${cantidad} peludos esperando`} una familia.
            </p>
          </div>
        </div>
        <Link
          to="/adopcion"
          onClick={subirAlInicio}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-marca-700 px-6 text-base font-semibold whitespace-nowrap text-white transition-colors hover:bg-marca-800"
        >
          Conocerlos
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
    </section>
  );
}
