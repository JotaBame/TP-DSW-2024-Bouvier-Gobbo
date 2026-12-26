import { Entity, ManyToOne, Property, type Rel } from '@mikro-orm/core';
import { EntidadBase } from '../../shared/db/entidad-base.js';
import type { Usuario } from './usuario.entity.js';

/** historialPesoUsuario: un peso que registró el usuario y en qué fecha. */
@Entity()
export class HistorialPesoUsuario extends EntidadBase {
  @ManyToOne({ entity: 'Usuario', deleteRule: 'cascade' })
  usuario!: Rel<Usuario>;

  /** AAAA-MM-DD, en la zona horaria del usuario. */
  @Property({ type: 'date' })
  fecha!: string;

  /** Peso en kg. */
  @Property({ type: 'decimal', precision: 5, scale: 2, runtimeType: 'number' })
  peso!: number;
}
