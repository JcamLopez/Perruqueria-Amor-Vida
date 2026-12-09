import { AppError } from './app.error.js';

// El servicio externo de archivos no respondió o rechazó la operación.
export class AlmacenamientoError extends AppError {
  constructor(mensaje = 'No fue posible acceder al almacenamiento de archivos. Inténtalo de nuevo') {
    super(mensaje, 502, 'ALMACENAMIENTO_NO_DISPONIBLE');
    this.name = 'AlmacenamientoError';
  }
}
