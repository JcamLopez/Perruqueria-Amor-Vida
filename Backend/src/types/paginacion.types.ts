// Forma estándar de las respuestas de listados paginados.
export interface ResultadoPaginado<T> {
  datos: T[];
  total: number;
  pagina: number;
  porPagina: number;
}
