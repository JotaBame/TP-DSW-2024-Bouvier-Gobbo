// Middleware que valida body, params y query con esquemas de zod.
// Lo validado queda en res.locals; req.body sigue siendo lo que mandó el cliente.
import type { RequestHandler } from 'express';
import type { z } from 'zod';

interface Esquemas {
  body?: z.ZodType;
  params?: z.ZodType;
  query?: z.ZodType;
}

export function validar(esquemas: Esquemas): RequestHandler {
  return (req, res, next) => {
    // parse() tira ZodError si algo no cumple; el middleware de errores responde 400.
    res.locals.body = esquemas.body?.parse(req.body);
    res.locals.params = esquemas.params?.parse(req.params);
    res.locals.query = esquemas.query?.parse(req.query);
    next();
  };
}
