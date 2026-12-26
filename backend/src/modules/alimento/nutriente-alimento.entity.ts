import { Entity, ManyToOne, Property, type Rel } from '@mikro-orm/core';
import type { Alimento } from './alimento.entity.js';
import { Nutriente } from '../nutriente/nutriente.entity.js';

/** nutriente_alimento: cuánto de un nutriente tiene un alimento. */
@Entity()
export class NutrienteAlimento {
  @ManyToOne({ entity: 'Alimento', primary: true, deleteRule: 'cascade' })
  alimento!: Rel<Alimento>;

  @ManyToOne(() => Nutriente, { primary: true, deleteRule: 'restrict' })
  nutriente!: Rel<Nutriente>;

  /** En la unidad del nutriente, cada 100 g (o 100 ml) del alimento. */
  @Property({ type: 'decimal', precision: 9, scale: 3, runtimeType: 'number' })
  cantidadPor100g!: number;
}
