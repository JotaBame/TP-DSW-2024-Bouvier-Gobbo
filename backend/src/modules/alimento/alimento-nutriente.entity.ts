import { Entity, ManyToOne, PrimaryKeyProp, Property, type Rel } from '@mikro-orm/core';
import { Alimento } from './alimento.entity.js';
import { Nutriente } from '../nutriente/nutriente.entity.js';

/** Cuánto de cada nutriente tiene un alimento, cada 100 g, 100 ml o por unidad. */
@Entity()
export class AlimentoNutriente {
  @ManyToOne(() => Alimento, { primary: true, deleteRule: 'cascade' })
  alimento!: Rel<Alimento>;

  @ManyToOne(() => Nutriente, { primary: true, deleteRule: 'restrict' })
  nutriente!: Rel<Nutriente>;

  [PrimaryKeyProp]?: ['alimento', 'nutriente'];

  @Property({ type: 'decimal', precision: 9, scale: 3, runtimeType: 'number' })
  cantidadCada100g!: number;
}
