import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

interface EsquemasEntrada {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

// Valida body, params y query con Zod. Si falla, el ZodError lo formatea error.middleware.ts.
export function validarEntrada(esquemas: EsquemasEntrada): RequestHandler {
  return (req, _res, next) => {
    if (esquemas.params) {
      esquemas.params.parse(req.params);
    }
    if (esquemas.query) {
      // En Express 5 `req.query` es un getter de solo lectura: se redefine en la instancia
      // para que los controladores reciban los valores ya validados y transformados.
      const consulta: unknown = esquemas.query.parse(req.query);
      Object.defineProperty(req, 'query', {
        value: consulta,
        writable: true,
        enumerable: true,
        configurable: true,
      });
    }
    if (esquemas.body) {
      req.body = esquemas.body.parse(req.body);
    }
    next();
  };
}
