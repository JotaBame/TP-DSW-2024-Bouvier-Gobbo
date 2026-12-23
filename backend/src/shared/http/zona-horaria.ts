// Middleware que lee la zona horaria del cliente, para saber qué día es "hoy" para cada usuario.
// El front la manda en todos los pedidos en el encabezado X-Zona-Horaria.
// Si no llega o no existe, se usa la de respaldo (ZONA_HORARIA, Argentina).
import type { RequestHandler } from 'express';
import { esZonaHorariaValida, ZONA_HORARIA } from '../fechas.js';

/** Nombre del encabezado (Express lo lee en minúsculas). */
export const ENCABEZADO_ZONA_HORARIA = 'x-zona-horaria';

// Le dice a TypeScript que res.locals tiene la zona horaria del pedido.
declare global {
  namespace Express {
    interface Locals {
      zonaHoraria?: string;
    }
  }
}

export const leerZonaHoraria: RequestHandler = (req, res, next) => {
  const zona = req.header(ENCABEZADO_ZONA_HORARIA)?.trim();
  res.locals.zonaHoraria = zona && esZonaHorariaValida(zona) ? zona : ZONA_HORARIA;
  next();
};

/** Zona horaria del pedido actual. Usar solo en rutas que pasaron por leerZonaHoraria. */
export const zonaHorariaDe = (locals: { zonaHoraria?: string }) => locals.zonaHoraria ?? ZONA_HORARIA;
