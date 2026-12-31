// Middleware que valida body, params y query con schemas de zod.
// Lo validado queda en res.locals; req.body sigue siendo lo que mandó el cliente.
// El middleware guarda sus schemas, y la documentación de la API (src/docs) los lee de ahí:
// así lo que se documenta es exactamente lo que se valida.
import type { RequestHandler } from 'express';
import type { z } from 'zod';

export interface Schemas {
  body?: z.ZodType;
  params?: z.ZodType;
  query?: z.ZodType;
}

/** Un middleware de validar(), con los schemas que usa. */
export type MiddlewareValidar = RequestHandler & { schemas: Schemas };

export function validar(schemas: Schemas): MiddlewareValidar {
  const middleware: RequestHandler = (req, res, next) => {
    // parse() tira ZodError si algo no cumple; el middleware de errores responde 400.
    res.locals.body = schemas.body?.parse(req.body);
    res.locals.params = schemas.params?.parse(req.params);
    res.locals.query = schemas.query?.parse(req.query);
    next();
  };
  return Object.assign(middleware, { schemas });
}
