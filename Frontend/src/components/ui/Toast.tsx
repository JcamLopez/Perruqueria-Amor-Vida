import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { cn } from '../../utils/cn';

export type TonoToast = 'exito' | 'error';

export interface ToastItem {
  id: number;
  tono: TonoToast;
  mensaje: string;
}

interface VisorToastsProps {
  toasts: ToastItem[];
  onDescartar: (id: number) => void;
}

// Pila de notificaciones: abajo al centro en móvil, abajo a la derecha en escritorio.
export function VisorToasts({ toasts, onDescartar }: VisorToastsProps) {
  return createPortal(
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 sm:items-end sm:p-6 print:hidden"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.tono === 'error' ? 'alert' : 'status'}
          className={cn(
            'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-control border bg-superficie py-3 pr-2 pl-3.5 shadow-suave animate-entrada-toast',
            toast.tono === 'error' ? 'border-peligro/30' : 'border-borde',
          )}
        >
          {toast.tono === 'error' ? (
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-peligro" />
          ) : (
            <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-exito" />
          )}
          <p className="flex-1 pt-px text-sm text-texto">{toast.mensaje}</p>
          <button
            type="button"
            onClick={() => onDescartar(toast.id)}
            aria-label="Cerrar notificación"
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-texto-suave hover:bg-marca-50 hover:text-marca-700"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      ))}
    </div>,
    document.body,
  );
}
