// Errores con código HTTP y el middleware que los convierte en respuestas.
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import {
  ForeignKeyConstraintViolationException,
  NotFoundError,
  UniqueConstraintViolationException,
} from '@mikro-orm/core';

/** Error que ya sabe con qué código HTTP responder. */
export class ErrorHttp extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly detalles?: unknown,
  ) {
    super(message);
  }
}

export const noEncontrado = (que: string) => new ErrorHttp(404, `${que} no existe.`);

/** Responde 404 a cualquier ruta que no esté definida. */
export const rutaInexistente: RequestHandler = (req, _res, next) => {
  next(new ErrorHttp(404, `La ruta ${req.method} ${req.path} no existe.`));
};

/**
 * Último middleware de la app: traduce cada error a un código HTTP.
 * Al cliente nunca le llega el detalle interno (SQL, stack); eso va a la consola.
 */
export const manejarErrores: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ErrorHttp) {
    res.status(error.status).json({ mensaje: error.message, detalles: error.detalles });
    return;
  }
  if (error instanceof ZodError) {
    res.status(400).json({
      mensaje: 'Los datos enviados no son válidos.',
      detalles: error.issues.map((p) => ({ campo: p.path.join('.'), problema: p.message })),
    });
    return;
  }
  if (error instanceof NotFoundError) {
    res.status(404).json({ mensaje: 'El recurso pedido no existe.' });
    return;
  }
  if (error instanceof UniqueConstraintViolationException) {
    res.status(409).json({ mensaje: 'Ya existe un registro con esos datos.' });
    return;
  }
  if (error instanceof ForeignKeyConstraintViolationException) {
    res.status(409).json({ mensaje: 'No se puede: otro registro depende de este.' });
    return;
  }
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ mensaje: 'El cuerpo de la petición no es JSON válido.' });
    return;
  }
  console.error(error);
  res.status(500).json({ mensaje: 'Ocurrió un error inesperado en el servidor.' });
};
