import { Entity, ManyToOne, PrimaryKeyProp, Property, type Rel } from '@mikro-orm/core';
import { Comida } from './comida.entity.js';
import { Alimento } from '../alimento/alimento.entity.js';

/**
 * Cuánto de un alimento lleva una comida, en la unidad del alimento (g, ml o unidades).
 * /calorias es derivado: se calcula al presentar la comida, no se guarda.
 */
@Entity()
export class AlimentoComida {
  @ManyToOne(() => Comida, { primary: true, deleteRule: 'cascade' })
  comida!: Rel<Comida>;

  @ManyToOne(() => Alimento, { primary: true, deleteRule: 'restrict' })
  alimento!: Rel<Alimento>;

  [PrimaryKeyProp]?: ['comida', 'alimento'];

  @Property({ type: 'decimal', precision: 8, scale: 2, runtimeType: 'number' })
  cantidadUnidad!: number;
}
