import { Cascade, Collection, Entity, Enum, ManyToOne, OneToMany, Property, type Opt, type Rel } from '@mikro-orm/core';
import { EntidadBase } from '../../shared/db/entidad-base.js';
import { HistorialPesoUsuario } from './historial-peso-usuario.entity.js';
import type { Dieta } from '../dieta/dieta.entity.js';

export enum Sexo {
  MASCULINO = 'masculino',
  FEMENINO = 'femenino',
}

export enum NivelActividad {
  BAJO = 'bajo',
  MEDIO = 'medio',
  ALTO = 'alto',
}

@Entity()
export class Usuario extends EntidadBase {
  @Property({ type: 'string', length: 80 })
  nombres!: string;

  @Property({ type: 'string', length: 80 })
  apellido!: string;

  @Property({ type: 'string', length: 160, unique: true })
  email!: string;

  @Enum({ items: () => Sexo })
  sexo!: Sexo;

  @Enum({ items: () => NivelActividad })
  nivelActividad!: NivelActividad;

  /**
   * Se guarda el hash de bcrypt, nunca la contraseña tal cual.
   * hidden: no sale en las respuestas. lazy: no se lee salvo que se pida.
   */
  @Property({ type: 'string', length: 100, hidden: true, lazy: true })
  contraseña!: string;

  /** Un admin usa la app igual que cualquier usuario y además gestiona alimentos, nutrientes y usuarios. */
  @Property({ type: 'boolean', default: false })
  esAdmin: Opt<boolean> = false;

  /** Altura en cm. */
  @Property({ type: 'integer' })
  altura!: number;

  /** AAAA-MM-DD */
  @Property({ type: 'date' })
  fechaNacimiento!: string;

  @Property({ type: 'datetime', onCreate: () => new Date() })
  fechaRegistro: Opt<Date> = new Date();

  /** historialPesoUsuario (1:N): cada peso que registró, con su fecha. El peso actual es el más nuevo. */
  @OneToMany(() => HistorialPesoUsuario, (h) => h.usuario, { cascade: [Cascade.PERSIST, Cascade.REMOVE], orphanRemoval: true })
  historialPeso = new Collection<HistorialPesoUsuario>(this);

  /**
   * dieta_actual (0:1): la dieta que sigue. Puede no seguir ninguna.
   * Si se borra esa dieta, queda sin dieta (set null).
   */
  @ManyToOne({ entity: 'Dieta', nullable: true, deleteRule: 'set null' })
  dietaActual?: Rel<Dieta> | null;
}
