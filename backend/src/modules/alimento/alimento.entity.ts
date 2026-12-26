import { Cascade, Collection, Entity, ManyToOne, OneToMany, Property, type Opt, type Rel } from '@mikro-orm/core';
import { EntidadBase } from '../../shared/db/entidad-base.js';
import type { TipoAlimento } from '../tipo-alimento/tipo-alimento.entity.js';
import { NutrienteAlimento } from './nutriente-alimento.entity.js';

/** Tope de calorías cada 100 g de un alimento. */
export const KCAL_MAXIMAS = 10000;

/** Cuántas unidades de un alimento "por unidad" puede llevar una comida como máximo (por ejemplo, huevos). */
export const UNIDADES_MAXIMAS_POR_COMIDA = 100;

/**
 * Alimento: una variedad o marca de un TipoAlimento
 * (por ejemplo, "Banana ecuatoriana" o un aceite de oliva de cierta marca).
 * Es lo que se usa en las comidas y lo que tiene nutrientes.
 */
@Entity()
export class Alimento extends EntidadBase {
  @ManyToOne({ entity: 'TipoAlimento', deleteRule: 'cascade' })
  tipoAlimento!: Rel<TipoAlimento>;

  @Property({ type: 'string', length: 100 })
  variedad!: string;

  // imagen: queda afuera de la tabla por ahora (pendiente).

  /** Calorías cada 100 g (o 100 ml). Enteras. */
  @Property({ type: 'integer' })
  kcalPor100g!: number;

  /**
   * false = dado de baja. Va atado al de su TipoAlimento.
   * Las comidas que ya lo usan lo conservan y le sugieren al usuario que lo cambie.
   */
  @Property({ type: 'boolean', default: true })
  activo: Opt<boolean> = true;

  /** nutriente_alimento: puede no tener ninguno cargado. */
  @OneToMany(() => NutrienteAlimento, (na) => na.alimento, { cascade: [Cascade.PERSIST, Cascade.REMOVE], orphanRemoval: true })
  nutrientes = new Collection<NutrienteAlimento>(this);
}
