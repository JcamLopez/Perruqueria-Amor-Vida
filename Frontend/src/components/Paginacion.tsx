import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './ui/Button';
import { Spinner } from './ui/Spinner';

interface PaginacionProps {
  pagina: number;
  porPagina: number;
  total: number;
  // Hay una consulta en curso mientras se muestran los datos anteriores.
  actualizando?: boolean;
  onCambiarPagina: (pagina: number) => void;
  sustantivo: { singular: string; plural: string };
}

const formatoNumero = new Intl.NumberFormat('es-CO');

export function Paginacion({ pagina, porPagina, total, actualizando = false, onCambiarPagina, sustantivo }: PaginacionProps) {
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const desde = total === 0 ? 0 : (pagina - 1) * porPagina + 1;
  const hasta = Math.min(pagina * porPagina, total);
  const nombre = total === 1 ? sustantivo.singular : sustantivo.plural;

  return (
    <nav
      aria-label="Paginación"
      className="mt-4 flex flex-col items-center gap-3 sm:flex-row sm:justify-between"
    >
      <p className="flex items-center gap-2 text-sm text-texto-suave" aria-live="polite">
        {actualizando && <Spinner tamano="sm" etiqueta="Actualizando" />}
        {total <= porPagina
          ? `${formatoNumero.format(total)} ${nombre}`
          : `Mostrando ${formatoNumero.format(desde)}–${formatoNumero.format(hasta)} de ${formatoNumero.format(total)} ${nombre}`}
      </p>
      {totalPaginas > 1 && (
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <Button
            variante="secundario"
            tamano="sm"
            className="flex-1 sm:flex-none"
            icono={<ChevronLeft aria-hidden className="size-4" />}
            disabled={pagina <= 1}
            onClick={() => onCambiarPagina(pagina - 1)}
          >
            Anterior
          </Button>
          <span className="px-2 text-sm whitespace-nowrap text-texto">
            Página {pagina} de {totalPaginas}
          </span>
          <Button
            variante="secundario"
            tamano="sm"
            className="flex-1 flex-row-reverse sm:flex-none"
            icono={<ChevronRight aria-hidden className="size-4" />}
            disabled={pagina >= totalPaginas}
            onClick={() => onCambiarPagina(pagina + 1)}
          >
            Siguiente
          </Button>
        </div>
      )}
    </nav>
  );
}
