import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { extraerDetallesError, extraerMensajeError } from '../services/api';

// Lleva los errores de validación del Backend a cada campo; si ninguno aplica, al error general.
export function aplicarErroresServidor<T extends FieldValues>(
  error: unknown,
  campos: readonly Path<T>[],
  setError: UseFormSetError<T>,
): void {
  const detalles = extraerDetallesError(error).filter((detalle) =>
    (campos as readonly string[]).includes(detalle.campo),
  );
  detalles.forEach((detalle) => setError(detalle.campo as Path<T>, { message: detalle.mensaje }));
  if (detalles.length === 0) {
    setError('root', { message: extraerMensajeError(error) });
  }
}
