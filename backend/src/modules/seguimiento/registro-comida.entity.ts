import { Entity, ManyToOne, Property, Unique, type Rel } from '@mikro-orm/core';
import { EntidadBase } from '../../shared/db/entidad-base.js';
import { ComidaDieta } from '../dieta/comida-dieta.entity.js';

/** Marca que el usuario consumió una comida de su dieta en una fecha. */
@Entity()
@Unique({ properties: ['comidaDieta', 'fecha'] })
export class RegistroComida extends EntidadBase {
  @ManyToOne(() => ComidaDieta, { deleteRule: 'cascade' })
  comidaDieta!: Rel<ComidaDieta>;

  /** Día en que la comió (AAAA-MM-DD, según la hora local del usuario). */
  @Property({ type: 'date' })
  fecha!: string;
}
