import { AppError } from './app.error.js';

export interface DetalleValidacion {
  campo: string;
  mensaje: string;
}

export class ValidationError extends AppError {
  constructor(mensaje = 'Los datos enviados no son válidos', detalles: DetalleValidacion[] = []) {
    super(mensaje, 400, 'VALIDACION', detalles);
    this.name = 'ValidationError';
  }
}
