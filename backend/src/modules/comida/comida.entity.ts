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

  /** Código para que cualquier usuario la copie. Lo genera el sistema (ver codigo-compartir.ts). */
  @Property({ type: 'string', length: 8, unique: true })
  codigoCompartir!: string;

  /** comida_usuario: el usuario que la arma. Cada usuario ve y usa solo sus comidas (puede copiar otras por código). */
  @ManyToOne(() => Usuario, { deleteRule: 'cascade' })
  usuario!: Rel<Usuario>;

  @OneToMany(() => AlimentoComida, (ac) => ac.comida, {
    cascade: [Cascade.PERSIST, Cascade.REMOVE],
    orphanRemoval: true,
  })
  alimentos = new Collection<AlimentoComida>(this);
}
