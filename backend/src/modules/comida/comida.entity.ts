import { Cascade, Collection, Entity, ManyToOne, OneToMany, Property, type Rel } from '@mikro-orm/core';
import { EntidadBase } from '../../shared/db/entidad-base.js';
import { Usuario } from '../usuario/usuario.entity.js';
import { ComidaAlimento } from './comida-alimento.entity.js';

/** Una comida que arma el usuario con alimentos (lo que antes llamábamos receta). */
@Entity()
export class Comida extends EntidadBase {
  @Property({ type: 'string', length: 100 })
  nombre!: string;

  @Property({ type: 'text', nullable: true })
  descripcion?: string | null;

  /** Dueño: cada usuario ve y usa solo sus comidas. */
  @ManyToOne(() => Usuario, { deleteRule: 'cascade' })
  usuario!: Rel<Usuario>;

  @OneToMany(() => ComidaAlimento, (ca) => ca.comida, {
    cascade: [Cascade.PERSIST, Cascade.REMOVE],
    orphanRemoval: true,
  })
  alimentos = new Collection<ComidaAlimento>(this);
}
