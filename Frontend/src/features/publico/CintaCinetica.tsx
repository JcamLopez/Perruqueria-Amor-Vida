import { Heart } from 'lucide-react';
import { useProgresoScroll, type EstadoScroll } from '../../hooks/useProgresoScroll';
import { cn } from '../../utils/cn';

const FILAS = [
  ['Baño', 'Peluquería', 'Spa', 'Cuidado'],
  ['Mimos', 'Estilo', 'Amor', 'Alegría'],
] as const;

// Mueve las dos filas en direcciones opuestas y acerca la frase central al pasar por el medio.
function pintar(nodo: HTMLElement, { recorrido, cercania }: EstadoScroll) {
  nodo.querySelectorAll<HTMLElement>('[data-fila]').forEach((fila) => {
    // Cada fila repite su contenido dos veces: al recorrer una mitad vuelve a empezar sin salto.
    const mitad = fila.scrollWidth / 2;
    if (mitad === 0) return;
    const avance = (((recorrido * 0.6) % mitad) + mitad) % mitad;
    const x = fila.dataset.fila === '0' ? -avance : avance - mitad;
    fila.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
  });
  const frase = nodo.querySelector<HTMLElement>('[data-frase]');
  if (frase) frase.style.transform = `scale(${(0.72 + cercania * 0.43).toFixed(3)})`;
}

function Fila({ indice }: { indice: 0 | 1 }) {
  const palabras = FILAS[indice];
  return (
    <div
      data-fila={indice}
      className={cn(
        'font-marca flex w-max text-5xl font-extrabold tracking-tight whitespace-nowrap will-change-transform sm:text-7xl lg:text-8xl',
        indice === 0 ? 'text-marca-700' : 'text-marca-100',
      )}
    >
      {[0, 1].map((mitad) => (
        <div key={mitad} className="flex">
          {[...palabras, ...palabras].map((palabra, posicion) => (
            <span key={posicion} className="flex items-center">
              <span className="px-4 sm:px-6">{palabra}</span>
              <span className="size-3 rounded-full bg-acento-500 sm:size-4" />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

// Franja editorial decorativa: los lectores de pantalla la omiten.
export function CintaCinetica() {
  const ref = useProgresoScroll<HTMLDivElement>(pintar);
  return (
    <div
      ref={ref}
      aria-hidden
      className="flex flex-col gap-4 overflow-x-clip border-y border-borde bg-superficie py-8 leading-tight select-none sm:gap-6 sm:py-12"
    >
      <Fila indice={0} />
      <div className="flex justify-center py-1">
        <p
          data-frase
          className="font-marca flex items-center gap-3 text-4xl font-extrabold whitespace-nowrap text-texto will-change-transform sm:text-6xl"
        >
          Amor y vida
          <Heart className="size-8 fill-acento-500 text-acento-500 sm:size-12" />
        </p>
      </div>
      <Fila indice={1} />
    </div>
  );
}
