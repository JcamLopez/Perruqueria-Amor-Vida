import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

interface EsquemasEntrada {
  body?: ZodType;
  params?: ZodType;
}

// Valida body y params con Zod. Si falla, el ZodError lo formatea error.middleware.ts.
export function validarEntrada(esquemas: EsquemasEntrada): RequestHandler {
  return (req, _res, next) => {
    if (esquemas.params) {
      esquemas.params.parse(req.params);
    }
    if (esquemas.body) {
      req.body = esquemas.body.parse(req.body);
    }
    next();
  };
}
