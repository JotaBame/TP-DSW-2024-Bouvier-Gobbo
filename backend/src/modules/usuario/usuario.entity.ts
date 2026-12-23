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

  @Enum({ items: () => Rol, default: Rol.USUARIO })
  rol: Opt<Rol> = Rol.USUARIO;

  /** Peso en kg. */
  @Property({ type: 'decimal', precision: 5, scale: 2, runtimeType: 'number' })
  peso!: number;

  /** Altura en cm. */
  @Property({ type: 'integer' })
  altura!: number;

  /** AAAA-MM-DD */
  @Property({ type: 'date' })
  fechaNacimiento!: string;

  @Property({ type: 'datetime', onCreate: () => new Date() })
  fechaRegistro: Opt<Date> = new Date();

  // /caloriasDiarias: atributo derivado, la suma de las calorías de las comidas del día
  // en la dieta seleccionada. Se calcula en dieta.service.ts (caloriasDiariasDe).
}
