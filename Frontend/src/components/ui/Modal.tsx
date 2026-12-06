import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../utils/cn';

const SELECTOR_ENFOCABLES =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface ModalProps {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  descripcion?: ReactNode;
  children: ReactNode;
  pie?: ReactNode;
  tamano?: 'sm' | 'md' | 'lg';
  // Evita cerrar mientras se guarda.
  bloqueado?: boolean;
}

const ANCHOS = { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' } as const;

// Atrapa el foco dentro del contenedor y lo devuelve al elemento previo al cerrar.
function useFocoAtrapado(activo: boolean, contenedor: RefObject<HTMLDivElement | null>, onEscape: () => void) {
  const onEscapeRef = useRef(onEscape);
  onEscapeRef.current = onEscape;

  useEffect(() => {
    if (!activo) return undefined;
    const previo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const nodo = contenedor.current;
    const primerCampo = nodo?.querySelector<HTMLElement>('input:not([disabled]), select, textarea');
    (primerCampo ?? nodo)?.focus();

    function alPresionar(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        evento.stopPropagation();
        onEscapeRef.current();
        return;
      }
      if (evento.key !== 'Tab' || !nodo) return;
      const enfocables = Array.from(nodo.querySelectorAll<HTMLElement>(SELECTOR_ENFOCABLES));
      if (enfocables.length === 0) return;
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo?.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero?.focus();
      }
    }

    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', alPresionar);
    return () => {
      document.removeEventListener('keydown', alPresionar);
      document.body.style.overflow = overflowPrevio;
      previo?.focus();
    };
  }, [activo, contenedor]);
}

export { useFocoAtrapado };

export function Modal({
  abierto,
  onCerrar,
  titulo,
  descripcion,
  children,
  pie,
  tamano = 'md',
  bloqueado = false,
}: ModalProps) {
  const contenedor = useRef<HTMLDivElement>(null);
  const idTitulo = useId();
  const idDescripcion = useId();
  const cerrar = () => {
    if (!bloqueado) onCerrar();
  };

  useFocoAtrapado(abierto, contenedor, cerrar);

  if (!abierto) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div aria-hidden className="absolute inset-0 bg-texto/40 backdrop-blur-[2px]" onClick={cerrar} />
      <div
        ref={contenedor}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={descripcion ? idDescripcion : undefined}
        tabIndex={-1}
        className={cn(
          'relative flex h-dvh w-full flex-col bg-superficie animate-entrada-modal focus:outline-none',
          'sm:h-auto sm:max-h-[calc(100dvh-3rem)] sm:rounded-modal sm:shadow-suave',
          ANCHOS[tamano],
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-borde px-5 pt-5 pb-4 sm:px-6">
          <div className="flex flex-col gap-1">
            <h2 id={idTitulo} className="text-lg font-bold text-texto">
              {titulo}
            </h2>
            {descripcion && (
              <div id={idDescripcion} className="text-sm text-texto-suave">
                {descripcion}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={cerrar}
            disabled={bloqueado}
            aria-label="Cerrar"
            className="-mt-1 -mr-2 flex size-10 shrink-0 items-center justify-center rounded-control text-texto-suave hover:bg-marca-50 hover:text-marca-700 disabled:opacity-50"
          >
            <X className="size-5" aria-hidden />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {pie && (
          <footer className="flex flex-col-reverse gap-2 border-t border-borde px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            {pie}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
}
