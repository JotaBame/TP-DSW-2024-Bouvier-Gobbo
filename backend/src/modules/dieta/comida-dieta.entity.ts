import { Entity, Enum, ManyToOne, Property, type Opt, type Rel } from '@mikro-orm/core';
import { EntidadBase } from '../../shared/db/entidad-base.js';
import { Dieta } from './dieta.entity.js';
import { Comida } from '../comida/comida.entity.js';

/** Día de la semana. El orden de declaración sigue Date.getDay() de JavaScript (domingo primero). */
export enum DiaSemana {
  DOMINGO = 'domingo',
  LUNES = 'lunes',
  MARTES = 'martes',
  MIERCOLES = 'miercoles',
  JUEVES = 'jueves',
  VIERNES = 'viernes',
  SABADO = 'sabado',
}

export const DIAS_EN_ORDEN: DiaSemana[] = [
  DiaSemana.LUNES,
  DiaSemana.MARTES,
  DiaSemana.MIERCOLES,
  DiaSemana.JUEVES,
  DiaSemana.VIERNES,
  DiaSemana.SABADO,
  DiaSemana.DOMINGO,
];

/** Una comida puesta en un día y horario de la dieta. */
@Entity()
export class ComidaDieta extends EntidadBase {
  @ManyToOne(() => Dieta, { deleteRule: 'cascade' })
  dieta!: Rel<Dieta>;

  @ManyToOne(() => Comida, { deleteRule: 'restrict' })
  comida!: Rel<Comida>;

  @Enum({ items: () => DiaSemana })
  diaSemana!: DiaSemana;

  /** HH:MM */
  @Property({ type: 'string', length: 5 })
  horario!: string;

  /**
   * Si ya la comió. Arranca en false.
   * Opt: le dice a TypeScript que no hace falta pasarla al crear, porque tiene valor por defecto.
   * Volver a false al empezar cada semana: pendiente, hoy nada lo hace.
   */
  @Property({ type: 'boolean', default: false })
  consumida: Opt<boolean> = false;
}
