// Arranca y cierra la conexión con la base.
import { MikroORM } from '@mikro-orm/mysql';
import config from '../../config/mikro-orm.config.js';

let instancia: MikroORM | undefined;

export async function iniciarOrm(): Promise<MikroORM> {
  instancia ??= await MikroORM.init(config);
  return instancia;
}

/** Devuelve el ORM ya iniciado. Falla si nadie llamó a iniciarOrm(). */
export function orm(): MikroORM {
  if (!instancia) throw new Error('El ORM no se inició: llamá a iniciarOrm() antes.');
  return instancia;
}

export async function cerrarOrm(): Promise<void> {
  await instancia?.close(true);
  instancia = undefined;
}
