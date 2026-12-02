import type { ReactNode } from 'react';

interface EncabezadoPaginaProps {
  titulo: string;
  descripcion?: ReactNode;
  accion?: ReactNode;
}

export function EncabezadoPagina({ titulo, descripcion, accion }: EncabezadoPaginaProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex max-w-2xl flex-col gap-1">
        <h1 className="text-xl font-bold text-texto sm:text-2xl">{titulo}</h1>
        {descripcion && <p className="text-texto-suave">{descripcion}</p>}
      </div>
      {accion && <div className="shrink-0">{accion}</div>}
    </div>
  );
}
