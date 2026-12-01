import { AppError } from './app.error.js';

export class NotFoundError extends AppError {
  constructor(mensaje = 'El recurso solicitado no existe') {
    super(mensaje, 404, 'NO_ENCONTRADO');
    this.name = 'NotFoundError';
  }
}
