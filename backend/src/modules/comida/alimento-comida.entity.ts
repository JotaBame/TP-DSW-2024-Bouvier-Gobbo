import { Entity, ManyToOne, type Opt, Property, type Rel } from '@mikro-orm/core';
import { Comida } from './comida.entity.js';
import { Alimento } from '../alimento/alimento.entity.js';

/** alimento_comida: cuánto de un alimento lleva una comida. */
@Entity()
export class AlimentoComida {
  @ManyToOne(() => Comida, { primary: true, deleteRule: 'cascade' })
  comida!: Rel<Comida>;

  @ManyToOne(() => Alimento, { primary: true, deleteRule: 'restrict' })
  alimento!: Rel<Alimento>;

  /**
   * En la unidad de medida de su TipoAlimento: gramos, mililitros o unidades.
   * Las calorías y los nutrientes se calculan cuando se muestran (ver calorias.ts).
   */
  @Property({ type: 'decimal', precision: 8, scale: 2, runtimeType: 'number' })
  cantidadAlimento!: number;

  /**
   * El admin cambió el valor nutricional del alimento (o la unidad o porción de su tipo) y el usuario todavía no lo vio.
   * Se marca al cambiar el alimento y se limpia cuando el usuario abre la comida.
   */
  @Property({ default: false })
  alimentoModificado: Opt<boolean> = false;
}
