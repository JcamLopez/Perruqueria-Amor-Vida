import { AppError } from './app.error.js';

// Conflicto con el estado actual de un recurso (p. ej. un valor único ya registrado).
export class ConflictoError extends AppError {
  constructor(mensaje: string, codigo = 'CONFLICTO', detalles?: unknown) {
    super(mensaje, 409, codigo, detalles);
    this.name = 'ConflictoError';
  }
}
