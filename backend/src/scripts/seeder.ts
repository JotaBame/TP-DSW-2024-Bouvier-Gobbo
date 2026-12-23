// Corre el seeder principal de MikroORM (src/seeders/DatabaseSeeder.ts).
//   pnpm seeder:run -> carga los datos demo. Se puede correr varias veces: no duplica nada.
import { iniciarOrm, cerrarOrm } from '../shared/db/orm.js';
import { DatabaseSeeder } from '../seeders/DatabaseSeeder.js';

const orm = await iniciarOrm();
try {
  await orm.getSeeder().seed(DatabaseSeeder);
  console.log('Datos demo cargados.');
} finally {
  await cerrarOrm();
}
