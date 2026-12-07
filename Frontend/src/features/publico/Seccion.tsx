import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface SeccionProps {
  id: string;
  titulo: string;
  descripcion?: string;
  children: ReactNode;
  className?: string;
}

export function Seccion({ id, titulo, descripcion, children, className }: SeccionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className={cn('scroll-mt-20 py-10', className)}>
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="mb-6 flex flex-col gap-2">
          <div aria-hidden className="costura w-20" />
          <h2 id={`${id}-titulo`} className="text-2xl font-bold text-texto">
            {titulo}
          </h2>
          {descripcion && <p className="max-w-2xl text-base text-texto-suave">{descripcion}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}
