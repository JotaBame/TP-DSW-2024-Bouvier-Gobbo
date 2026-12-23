import { Cascade, Collection, Entity, ManyToOne, OneToMany, Property, type Opt, type Rel } from '@mikro-orm/core';
import { EntidadBase } from '../../shared/db/entidad-base.js';
import { Usuario } from '../usuario/usuario.entity.js';
import { ComidaDieta } from './comida-dieta.entity.js';
import { hoyIso } from '../../shared/fechas.js';

/** Plan semanal de comidas, que se repite cada semana. */
@Entity()
export class Dieta extends EntidadBase {
  /**
   * AAAA-MM-DD. Al crearla desde la API se pone el día de hoy en la zona horaria del usuario.
   * Si nadie la pone (por ejemplo, el seeder), onCreate usa la zona de respaldo al guardarla.
   * Sin valor inicial a propósito: si no, MikroORM toma la fecha de hoy como valor por defecto
   * fijo de la columna y cada día aparece una migración nueva.
   */
  @Property({ type: 'date', onCreate: () => hoyIso() })
  fechaCreacion!: Opt<string>;

  /** Peso objetivo en kg. */
  @Property({ type: 'decimal', precision: 5, scale: 2, runtimeType: 'number' })
  pesoObjetivo!: number;

  @Property({ type: 'string', length: 200 })
  objetivoDieta!: string;

  /** La dieta que el usuario eligió seguir. Una sola por usuario. */
  @Property({ type: 'boolean', default: false })
  seleccionada: Opt<boolean> = false;

  @ManyToOne(() => Usuario, { deleteRule: 'cascade' })
  usuario!: Rel<Usuario>;

  @OneToMany(() => ComidaDieta, (cd) => cd.dieta, {
    cascade: [Cascade.PERSIST, Cascade.REMOVE],
    orphanRemoval: true,
  })
  comidas = new Collection<ComidaDieta>(this);
}
