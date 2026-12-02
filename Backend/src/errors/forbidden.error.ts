import { AppError } from './app.error.js';

export class ForbiddenError extends AppError {
  constructor(mensaje = 'No tienes permiso para realizar esta acción') {
    super(mensaje, 403, 'SIN_PERMISO');
    this.name = 'ForbiddenError';
  }
}
