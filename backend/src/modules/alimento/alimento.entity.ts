import { Cascade, Collection, Entity, Enum, OneToMany, Property, type Opt } from '@mikro-orm/core';
import { EntidadBase } from '../../shared/db/entidad-base.js';
import { AlimentoNutriente } from './alimento-nutriente.entity.js';

/** Cómo se mide el alimento: gramos, mililitros o unidades. */
export enum UnidadAlimento {
  GRAMO = 'g',
  MILILITRO = 'ml',
  UNIDAD = 'unidad',
}

/**
 * Cantidad a la que se refieren kcalCada100g y cantidadCada100g:
 * 100 g, 100 ml o 1 unidad (por ejemplo, 1 huevo).
 */
export const CANTIDAD_BASE: Record<UnidadAlimento, number> = {
  [UnidadAlimento.GRAMO]: 100,
  [UnidadAlimento.MILILITRO]: 100,
  [UnidadAlimento.UNIDAD]: 1,
};

@Entity()
export class Alimento extends EntidadBase {
  @Property({ type: 'string', length: 100 })
  nombre!: string;

  @Property({ type: 'string', length: 80 })
  marca!: string;

  @Enum({ items: () => UnidadAlimento })
  unidadMedida!: UnidadAlimento;

  @Property({ type: 'boolean', default: false })
  esVegetariano: Opt<boolean> = false;

  @Property({ type: 'boolean', default: false })
  esVegano: Opt<boolean> = false;

  // imagen: pendiente hasta que lo confirme el profesor.

  /** Calorías cada 100 g, cada 100 ml o por unidad (ver CANTIDAD_BASE). */
  @Property({ type: 'decimal', precision: 7, scale: 2, runtimeType: 'number' })
  kcalCada100g!: number;

  /**
   * false = dado de baja por un admin. Las comidas que lo usan avisan al usuario
   * que lo reemplace.
   */
  @Property({ type: 'boolean', default: true })
  activo: Opt<boolean> = true;

  @OneToMany(() => AlimentoNutriente, (an) => an.alimento, {
    cascade: [Cascade.PERSIST, Cascade.REMOVE],
    orphanRemoval: true,
  })
  nutrientes = new Collection<AlimentoNutriente>(this);
}
