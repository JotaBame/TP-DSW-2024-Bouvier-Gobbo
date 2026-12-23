import { Cascade, Collection, Entity, ManyToOne, OneToMany, Property, type Rel } from '@mikro-orm/core';
import { EntidadBase } from '../../shared/db/entidad-base.js';
import { Usuario } from '../usuario/usuario.entity.js';
import { ComidaDieta } from './comida-dieta.entity.js';

/**
 * Plan semanal de comidas que se repite cada semana.
 * Un usuario puede tener varias; la vigente es la de fecha de inicio más reciente
 * que ya empezó.
 */
@Entity()
export class Dieta extends EntidadBase {
  @Property({ type: 'string', length: 100 })
  nombre!: string;

  /** AAAA-MM-DD */
  @Property({ type: 'date' })
  fechaInicio!: string;

  /** Peso objetivo en kg. */
  @Property({ type: 'decimal', precision: 5, scale: 2, runtimeType: 'number', nullable: true })
  pesoObjetivo?: number | null;

  /** Para qué es la dieta: bajar de peso, ganar masa muscular, etc. */
  @Property({ type: 'string', length: 200, nullable: true })
  objetivo?: string | null;

  @ManyToOne(() => Usuario, { deleteRule: 'cascade' })
  usuario!: Rel<Usuario>;

  @OneToMany(() => ComidaDieta, (cd) => cd.dieta, {
    cascade: [Cascade.PERSIST, Cascade.REMOVE],
    orphanRemoval: true,
  })
  comidas = new Collection<ComidaDieta>(this);
}
