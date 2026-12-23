// Middleware que valida body, params y query con schemas de zod.
// Lo validado queda en res.locals; req.body sigue siendo lo que mandó el cliente.
import type { RequestHandler } from 'express';
import type { z } from 'zod';

interface Schemas {
  body?: z.ZodType;
  params?: z.ZodType;
  query?: z.ZodType;
}

export function validar(schemas: Schemas): RequestHandler {
  return (req, res, next) => {
    // parse() tira ZodError si algo no cumple; el middleware de errores responde 400.
    res.locals.body = schemas.body?.parse(req.body);
    res.locals.params = schemas.params?.parse(req.params);
    res.locals.query = schemas.query?.parse(req.query);
    next();
  };
}
