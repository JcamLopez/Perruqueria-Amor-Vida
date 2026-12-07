import type { ReactNode } from 'react';
import { useAnimacionEntrada } from '../../hooks/useAnimacionEntrada';
import { cn } from '../../utils/cn';

interface SeccionProps {
  id: string;
  // Frase corta sobre el título (en morado).
  antetitulo: string;
  titulo: string;
  descripcion?: string;
  children: ReactNode;
  // Fondo alterno cálido para separar secciones sin líneas.
  fondo?: 'blanco' | 'crema' | 'rosado';
  // Contenido a la derecha del encabezado (ej. un enlace).
  extra?: ReactNode;
}

export function Seccion({ id, antetitulo, titulo, descripcion, children, fondo = 'blanco', extra }: SeccionProps) {
  const revelar = useAnimacionEntrada<HTMLDivElement>();
  return (
    <section
      id={id}
      aria-labelledby={`${id}-titulo`}
      className={cn('scroll-mt-16 py-14 sm:py-20', fondo === 'crema' ? 'bg-crema' : fondo === 'rosado' ? 'bg-acento-50' : 'bg-superficie')}
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div
          ref={revelar}
          data-revelar
          className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="flex max-w-2xl flex-col gap-3">
            <p className="flex items-center gap-3 text-sm font-semibold text-marca-700">
              <span aria-hidden className="costura w-10" />
              {antetitulo}
            </p>
            <h2 id={`${id}-titulo`} className="text-3xl leading-tight font-extrabold text-texto sm:text-4xl">
              {titulo}
            </h2>
            {descripcion && <p className="text-base text-texto-suave">{descripcion}</p>}
          </div>
          {extra}
        </div>
        {children}
      </div>
    </section>
  );
}
