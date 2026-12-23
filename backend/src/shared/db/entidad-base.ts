import { PrimaryKey } from '@mikro-orm/core';

/** Id autoincremental que comparten las entidades con clave propia. */
export abstract class EntidadBase {
  @PrimaryKey({ type: 'integer', autoincrement: true })
  id!: number;
}
