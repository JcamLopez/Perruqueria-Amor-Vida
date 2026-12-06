import { Search, X } from 'lucide-react';
import { useId } from 'react';
import { claseControl } from './ui/Input';
import { cn } from '../utils/cn';

interface CampoBusquedaProps {
  etiqueta: string;
  placeholder: string;
  valor: string;
  onCambiar: (valor: string) => void;
  className?: string;
}

// Campo de búsqueda con lupa y botón para limpiar. La etiqueta es solo para lectores de pantalla.
export function CampoBusqueda({ etiqueta, placeholder, valor, onCambiar, className }: CampoBusquedaProps) {
  const id = useId();
  return (
    <div className={cn('relative', className)}>
      <label htmlFor={id} className="sr-only">
        {etiqueta}
      </label>
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-texto-suave" />
      <input
        id={id}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        placeholder={placeholder}
        value={valor}
        onChange={(evento) => onCambiar(evento.target.value)}
        className={cn(claseControl, 'pr-10 pl-10 [&::-webkit-search-cancel-button]:hidden')}
      />
      {valor !== '' && (
        <button
          type="button"
          onClick={() => onCambiar('')}
          aria-label="Limpiar búsqueda"
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-control text-texto-suave hover:text-marca-700"
        >
          <X aria-hidden className="size-4" />
        </button>
      )}
    </div>
  );
}
