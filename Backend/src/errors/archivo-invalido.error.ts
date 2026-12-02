import { AppError } from './app.error.js';

// Archivo cuyo tipo (extensión, MIME o contenido real) no está permitido.
export class ArchivoInvalidoError extends AppError {
  constructor(mensaje = 'El tipo de archivo no está permitido. Solo se aceptan PDF, JPG, JPEG y PNG') {
    super(mensaje, 415, 'TIPO_ARCHIVO_NO_PERMITIDO');
    this.name = 'ArchivoInvalidoError';
  }
}
