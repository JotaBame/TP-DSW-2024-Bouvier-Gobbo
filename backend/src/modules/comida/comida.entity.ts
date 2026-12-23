import { Cascade, Collection, Entity, ManyToOne, OneToMany, Property, type Rel } from '@mikro-orm/core';
import { EntidadBase } from '../../shared/db/entidad-base.js';
import { Usuario } from '../usuario/usuario.entity.js';
import { AlimentoComida } from './alimento-comida.entity.js';

@Entity()
export class Comida extends EntidadBase {
  @Property({ type: 'string', length: 100 })
  nombre!: string;

  @Property({ type: 'text' })
  descripcion!: string;

  /** Usuario que la publica. Cada usuario ve y usa solo sus comidas. */
  @ManyToOne(() => Usuario, { deleteRule: 'cascade' })
  usuario!: Rel<Usuario>;

  @OneToMany(() => AlimentoComida, (ac) => ac.comida, {
    cascade: [Cascade.PERSIST, Cascade.REMOVE],
    orphanRemoval: true,
  })
  alimentos = new Collection<AlimentoComida>(this);
}
