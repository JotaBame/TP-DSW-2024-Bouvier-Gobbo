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

  /**
   * Cuántos días piensa seguirla el usuario, contando desde fechaCreacion. Es opcional:
   * sin valor, la dieta no tiene fecha de fin.
   */
  @Property({ type: 'integer', nullable: true })
  duracionEnDias: Opt<number> | null = null;

  /** Código para que cualquier usuario la copie. Lo genera el sistema (ver codigo-compartir.ts). */
  @Property({ type: 'string', length: 8, unique: true })
  codigoCompartir!: string;

  // /kcalDiarias: atributo derivado, se calcula con los datos del usuario (ver calorias.ts, kcalDiarias).

  /** usuario_dietas: el usuario que la creó. */
  @ManyToOne(() => Usuario, { deleteRule: 'cascade' })
  usuario!: Rel<Usuario>;

  @OneToMany(() => ComidaDieta, (cd) => cd.dieta, {
    cascade: [Cascade.PERSIST, Cascade.REMOVE],
    orphanRemoval: true,
  })
  comidas = new Collection<ComidaDieta>(this);
}
