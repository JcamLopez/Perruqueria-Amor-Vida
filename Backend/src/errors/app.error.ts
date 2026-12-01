export class AppError extends Error {
  public readonly statusCode: number;
  public readonly codigo: string;
  public readonly detalles: unknown;

  constructor(mensaje: string, statusCode = 500, codigo = 'ERROR_INTERNO', detalles?: unknown) {
    super(mensaje);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}
