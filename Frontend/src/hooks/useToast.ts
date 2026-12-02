import { useContext } from 'react';
import { ToastContext, type ToastContextValor } from '../context/ToastContext';

export function useToast(): ToastContextValor {
  const contexto = useContext(ToastContext);
  if (!contexto) {
    throw new Error('useToast debe usarse dentro de <ToastProvider>');
  }
  return contexto;
}
