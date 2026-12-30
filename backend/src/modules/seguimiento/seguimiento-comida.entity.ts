import { Entity, Enum, ManyToOne, Property, Unique, type Opt, type Rel } from '@mikro-orm/core';
import { EntidadBase } from '../../shared/db/entidad-base.js';
import { ComidaDieta, DiaSemana } from '../dieta/comida-dieta.entity.js';

export enum EstadoSeguimiento {
  PENDIENTE = 'pendiente',
  /** El usuario la marcó como consumida. */
  CUMPLIDO = 'cumplido',
  /** Pasó el día y quedó pendiente: se marca sola. */
  OMITIDO = 'omitido',
}

/**
 * SeguimientoComida: una comida de la dieta en un día puntual. Una ComidaDieta tiene uno por cada fecha.
 * Guarda su propio día y horario, copiados de la ComidaDieta cuando se crea: si después se cambia
 * el horario en la dieta, el historial queda como fue.
 * Se crea en pendiente cada día (ver seguimiento.service.ts) y se borra a los 3 meses.
 * Si se borra la dieta (o se saca esa comida de la dieta), sus seguimientos se borran con ella.
 */
@Entity()
@Unique({ properties: ['comidaDieta', 'fechaHora'] })
export class SeguimientoComida extends EntidadBase {
  @ManyToOne(() => ComidaDieta, { deleteRule: 'cascade' })
  comidaDieta!: Rel<ComidaDieta>;

  /**
   * Día y horario de la comida, en la hora local del usuario.
   * Se guarda la hora "de reloj" del usuario tal cual (como si fuera UTC): así el día no se corre con la zona horaria.
   */
  @Property({ type: 'datetime' })
  fechaHora!: Date;

  /** Copia del día de la ComidaDieta cuando se creó. */
  @Enum({ items: () => DiaSemana })
  diaSemana!: DiaSemana;

  /** Copia del horario (HH:MM) de la ComidaDieta cuando se creó. */
  @Property({ type: 'string', length: 5 })
  horario!: string;

  @Enum({ items: () => EstadoSeguimiento, default: EstadoSeguimiento.PENDIENTE })
  estado: Opt<EstadoSeguimiento> = EstadoSeguimiento.PENDIENTE;

  // Las calorías y los nutrientes consumidos se calculan con la comida como está hoy.
  // Antes de un cambio que altere días pasados, la API pide confirmación.
}
