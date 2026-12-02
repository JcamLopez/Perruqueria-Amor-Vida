import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { Card } from './Card';

export interface ColumnaTabla<T> {
  clave: string;
  encabezado: string;
  celda: (fila: T) => ReactNode;
  // Clases para la celda en escritorio (ancho, alineación).
  className?: string;
  // Se oculta en la vista de tarjetas móvil (p. ej. porque ya va en el título).
  ocultarEnMovil?: boolean;
}

interface TableProps<T> {
  filas: T[];
  columnas: ColumnaTabla<T>[];
  obtenerClave: (fila: T) => string | number;
  // Encabezado de la tarjeta en móvil.
  tituloMovil: (fila: T) => ReactNode;
  acciones?: (fila: T) => ReactNode;
  etiquetaTabla: string;
}

// Tabla en escritorio (≥768 px) y lista de tarjetas en móvil, con la misma definición de columnas.
export function Table<T>({ filas, columnas, obtenerClave, tituloMovil, acciones, etiquetaTabla }: TableProps<T>) {
  return (
    <>
      <Card className="hidden overflow-hidden md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{etiquetaTabla}</caption>
          <thead className="border-b border-borde bg-fondo/60">
            <tr>
              {columnas.map((columna) => (
                <th
                  key={columna.clave}
                  scope="col"
                  className={cn('px-4 py-3 text-xs font-semibold text-texto-suave', columna.className)}
                >
                  {columna.encabezado}
                </th>
              ))}
              {acciones && (
                <th scope="col" className="px-4 py-3 text-right text-xs font-semibold text-texto-suave">
                  <span className="sr-only">Acciones</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-borde">
            {filas.map((fila) => (
              <tr key={obtenerClave(fila)} className="transition-colors hover:bg-marca-50/40">
                {columnas.map((columna) => (
                  <td key={columna.clave} className={cn('px-4 py-3.5 align-middle', columna.className)}>
                    {columna.celda(fila)}
                  </td>
                ))}
                {acciones && (
                  <td className="px-4 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1">{acciones(fila)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <ul className="flex flex-col gap-3 md:hidden" aria-label={etiquetaTabla}>
        {filas.map((fila) => (
          <li key={obtenerClave(fila)}>
            <Card className="flex flex-col gap-3 p-4">
              <div className="font-semibold text-texto">{tituloMovil(fila)}</div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                {columnas
                  .filter((columna) => !columna.ocultarEnMovil)
                  .map((columna) => (
                    <div key={columna.clave} className="contents">
                      <dt className="text-texto-suave">{columna.encabezado}</dt>
                      <dd className="min-w-0 text-texto">{columna.celda(fila)}</dd>
                    </div>
                  ))}
              </dl>
              {acciones && (
                <div className="-mx-1 flex flex-wrap gap-1 border-t border-borde pt-2">{acciones(fila)}</div>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
