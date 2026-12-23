// Crea, aplica o deshace migraciones.
//   pnpm migration:create [nombre] -> compara las entidades con la última foto de la base y genera el SQL del cambio
//   pnpm migration:up      -> aplica las migraciones que falten
//   pnpm migration:down     -> deshace la última
// Cada migración generada se revisa y se commitea, así cada ambiente queda igual.
import { iniciarOrm, cerrarOrm } from '../shared/db/orm.js';

const [accion, nombre] = process.argv.slice(2);
const orm = await iniciarOrm();
const migrador = orm.getMigrator();

try {
  switch (accion) {
    case 'crear': {
      const resultado = await migrador.createMigration(undefined, false, false, nombre);
      console.log(resultado.fileName ? `Migración creada: ${resultado.fileName}` : 'No hay cambios en las entidades.');
      break;
    }
    case 'aplicar': {
      const aplicadas = await migrador.up();
      console.log(aplicadas.length ? `Aplicadas: ${aplicadas.map((m) => m.name).join(', ')}` : 'La base ya está al día.');
      break;
    }
    case 'deshacer': {
      const deshechas = await migrador.down();
      console.log(deshechas.length ? `Deshecha: ${deshechas.map((m) => m.name).join(', ')}` : 'No hay nada para deshacer.');
      break;
    }
    default:
      console.error('Uso: migraciones.ts crear | aplicar | deshacer');
      process.exitCode = 1;
  }
} finally {
  await cerrarOrm();
}
