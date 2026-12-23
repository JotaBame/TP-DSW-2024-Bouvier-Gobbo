import { Entity, Enum, Property } from '@mikro-orm/core';
import { EntidadBase } from '../../shared/db/entidad-base.js';

export enum TipoNutriente {
  MACRO = 'macro',
  MICRO = 'micro',
}

@Entity()
export class Nutriente extends EntidadBase {
  @Property({ type: 'string', length: 60, unique: true })
  nombre!: string;

  /** Unidad en la que se mide: g, mg, µg... */
  @Property({ type: 'string', length: 10 })
  unidadMedida!: string;

  @Enum({ items: () => TipoNutriente })
  tipo!: TipoNutriente;
}
