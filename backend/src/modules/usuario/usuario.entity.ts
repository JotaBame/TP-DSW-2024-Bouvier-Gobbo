import { Entity, Enum, Property, type Opt } from '@mikro-orm/core';
import { EntidadBase } from '../../shared/db/entidad-base.js';

export enum Rol {
  ADMIN = 'admin',
  USUARIO = 'usuario',
}

export enum Sexo {
  MASCULINO = 'masculino',
  FEMENINO = 'femenino',
}

/** Qué tanto se mueve la persona; multiplica las calorías de base. */
export enum NivelActividad {
  SEDENTARIO = 'sedentario',
  LIGERO = 'ligero',
  MODERADO = 'moderado',
  INTENSO = 'intenso',
  MUY_INTENSO = 'muy_intenso',
}

@Entity()
export class Usuario extends EntidadBase {
  @Property({ type: 'string', length: 80 })
  nombres!: string;

  @Property({ type: 'string', length: 80 })
  apellido!: string;

  @Property({ type: 'string', length: 160, unique: true })
  email!: string;

  /** Hash de bcrypt. La contraseña en sí nunca se guarda. hidden: no sale en las respuestas. */
  @Property({ type: 'string', length: 100, hidden: true, lazy: true })
  passwordHash!: string;

  @Enum({ items: () => Rol, default: Rol.USUARIO })
  rol: Opt<Rol> = Rol.USUARIO;

  @Enum({ items: () => Sexo })
  sexo!: Sexo;

  @Enum({ items: () => NivelActividad })
  nivelActividad!: NivelActividad;

  /** Peso en kg. */
  @Property({ type: 'decimal', precision: 5, scale: 2, runtimeType: 'number' })
  peso!: number;

  /** Altura en cm. */
  @Property({ type: 'integer' })
  altura!: number;

  /** AAAA-MM-DD */
  @Property({ type: 'date' })
  fechaNacimiento!: string;
}
