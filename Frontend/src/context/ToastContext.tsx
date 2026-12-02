import { createContext, useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { VisorToasts, type ToastItem, type TonoToast } from '../components/ui/Toast';

export interface ToastContextValor {
  mostrar: (tono: TonoToast, mensaje: string) => void;
  exito: (mensaje: string) => void;
  error: (mensaje: string) => void;
  limpiar: () => void;
}

export const ToastContext = createContext<ToastContextValor | null>(null);

const DURACION_MS = 4500;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const siguienteId = useRef(1);

  const descartar = useCallback((id: number) => {
    setToasts((actuales) => actuales.filter((toast) => toast.id !== id));
  }, []);

  const mostrar = useCallback(
    (tono: TonoToast, mensaje: string) => {
      const id = siguienteId.current++;
      setToasts((actuales) => [...actuales.slice(-2), { id, tono, mensaje }]);
      window.setTimeout(() => descartar(id), tono === 'error' ? DURACION_MS * 1.5 : DURACION_MS);
    },
    [descartar],
  );

  const valor = useMemo<ToastContextValor>(
    () => ({
      mostrar,
      exito: (mensaje) => mostrar('exito', mensaje),
      error: (mensaje) => mostrar('error', mensaje),
      limpiar: () => setToasts([]),
    }),
    [mostrar],
  );

  return (
    <ToastContext.Provider value={valor}>
      {children}
      <VisorToasts toasts={toasts} onDescartar={descartar} />
    </ToastContext.Provider>
  );
}
