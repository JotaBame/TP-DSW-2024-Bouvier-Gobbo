import { RequestContext } from '@mikro-orm/core';
import { orm } from './orm.js';

/**
 * Corre una función con un EntityManager propio, como si fuera una petición.
 * Sirve para los scripts, que no pasan por el middleware de Express.
 */
export function conContexto<T>(fn: () => Promise<T>): Promise<T> {
  return RequestContext.create(orm().em, fn);
}
