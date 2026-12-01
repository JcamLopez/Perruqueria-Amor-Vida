import { AppError } from './app.error.js';

export class UnauthorizedError extends AppError {
  constructor(mensaje = 'Debes iniciar sesión para continuar') {
    super(mensaje, 401, 'NO_AUTORIZADO');
    this.name = 'UnauthorizedError';
  }
}
