import { AppError } from './app.error.js';

export class DemasiadasSolicitudesError extends AppError {
  constructor(mensaje: string) {
    super(mensaje, 429, 'DEMASIADAS_SOLICITUDES');
    this.name = 'DemasiadasSolicitudesError';
  }
}
