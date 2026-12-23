// Configuración de MikroORM: entidades, conexión y migraciones.
import 'reflect-metadata';
import { defineConfig } from '@mikro-orm/mysql';
import { Migrator } from '@mikro-orm/migrations';
import { SeedManager } from '@mikro-orm/seeder';
import { SqlHighlighter } from '@mikro-orm/sql-highlighter';
import { env, urlBaseDeDatos } from './env.js';
import { entidades } from '../shared/db/entidades.js';

export default defineConfig({
  clientUrl: urlBaseDeDatos,
  // Se listan las clases a mano: así solo existen en la base las entidades que usamos.
  entities: entidades,
  extensions: [Migrator, SeedManager],
  migrations: {
    // Con tsx (desarrollo) se leen los .ts; con node (producción), los .js compilados.
    path: 'dist/migrations',
    pathTs: 'src/migrations',
    emit: 'ts',
    // MySQL confirma solo cada cambio de estructura (DDL), así que una transacción por migración no sirve.
    transactional: false,
    snapshot: true,
    // Mismo nombre de archivo en cualquier ambiente (si no, incluye el nombre de la base).
    snapshotName: '.snapshot',
  },
  // Datos demo: src/seeders (DatabaseSeeder es el principal). Con node (producción), los .js compilados.
  seeder: {
    path: 'dist/seeders',
    pathTs: 'src/seeders',
    defaultSeeder: 'DatabaseSeeder',
    emit: 'ts',
  },
  // Muestra el SQL en la consola solo en desarrollo, con colores.
  debug: env.NODE_ENV === 'development',
  highlighter: new SqlHighlighter(),
  schemaGenerator: {
    disableForeignKeys: true,
    createForeignKeyConstraints: true,
  },
  // Fechas en UTC dentro de la base; el front las muestra en la hora local.
  timezone: '+00:00',
  forceUtcTimezone: true,
});
