import { AppError } from './app.error.js';

export class ReglaNegocioError extends AppError {
  constructor(mensaje: string) {
    super(mensaje, 409, 'REGLA_NEGOCIO');
    this.name = 'ReglaNegocioError';
  }
}
