import { PrimaryKey, Property, type Opt } from '@mikro-orm/core';

/** Campos que comparten las entidades con id propio. */
export abstract class EntidadBase {
  @PrimaryKey({ type: 'integer', autoincrement: true })
  id!: number;

  @Property({ type: 'datetime', onCreate: () => new Date() })
  creadoEn: Opt<Date> = new Date();

  @Property({ type: 'datetime', onCreate: () => new Date(), onUpdate: () => new Date() })
  actualizadoEn: Opt<Date> = new Date();
}
