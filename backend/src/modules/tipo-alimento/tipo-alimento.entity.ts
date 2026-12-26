import { Cascade, Collection, Entity, Enum, OneToMany, Property, type Opt } from '@mikro-orm/core';
import { EntidadBase } from '../../shared/db/entidad-base.js';
import { Alimento } from '../alimento/alimento.entity.js';

/** Cómo se mide el alimento: gramos, mililitros o unidades. */
export enum UnidadAlimento {
  GRAMO = 'g',
  MILILITRO = 'ml',
  UNIDAD = 'unidad',
}

/** Porción de referencia por defecto: 100 g (o 100 ml). */
export const PORCION_POR_DEFECTO = 100;

/**
 * TipoAlimento: el alimento en general (por ejemplo, "Banana" o "Aceite de oliva").
 * Sus variedades o marcas son los Alimento.
 */
@Entity()
export class TipoAlimento extends EntidadBase {
  @Property({ type: 'string', length: 100, unique: true })
  nombre!: string;

  @Enum({ items: () => UnidadAlimento })
  unidadMedida!: UnidadAlimento;

  /**
   * Gramos (o ml) de una porción. Por defecto 100.
   * En los alimentos que se miden por unidad, es lo que pesa en promedio una unidad (un huevo, unos 50 g).
   * El 100 por defecto lo pone la app al crearlo (PORCION_POR_DEFECTO), no la base:
   * MikroORM compara mal los valores por defecto decimales y generaría una migración nueva cada vez.
   */
  @Property({ type: 'decimal', precision: 7, scale: 2, runtimeType: 'number' })
  porcionReferencia!: number;

  @Property({ type: 'boolean', default: false })
  esVegetariano: Opt<boolean> = false;

  @Property({ type: 'boolean', default: false })
  esVegano: Opt<boolean> = false;

  /** false = dado de baja. Dar de baja o reactivar un tipo hace lo mismo con todos sus Alimento. */
  @Property({ type: 'boolean', default: true })
  activo: Opt<boolean> = true;

  /** alimento_variedad (1:N): sus variedades. Puede no tener ninguna. */
  @OneToMany(() => Alimento, (a) => a.tipoAlimento, { cascade: [Cascade.PERSIST, Cascade.REMOVE] })
  alimentos = new Collection<Alimento>(this);
}
