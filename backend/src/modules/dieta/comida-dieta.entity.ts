import { Entity, Enum, ManyToOne, Property, type Rel } from '@mikro-orm/core';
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

/**
 * Una comida puesta en un día y hora de la dieta.
 * Es una clase común (no de asociación) para que la misma comida
 * pueda repetirse en distintos días de la misma dieta.
 */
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
  horaAproximada!: string;
}
