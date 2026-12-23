import 'dotenv/config';
import { defineConfig } from '@mikro-orm/mysql';
import { Migrator } from '@mikro-orm/migrations';

import { SqlHighlighter } from '@mikro-orm/sql-highlighter';

export default defineConfig({
  clientUrl: process.env.DATABASE_URL,
  entities: ['dist/**/*.{entity,entidad}.js'], // compiled files
  entitiesTs: ['src/**/*.{entity,entidad}.ts'], // source files
  highlighter: new SqlHighlighter(), // coloured SQL in the terminal
  debug: process.env.NODE_ENV !== 'production', // log queries
  schemaGenerator: {
    disableForeignKeys: true,
    createForeignKeyConstraints: true,
    ignoreSchema: [],
  },
  extensions: [Migrator], // turns migrations on
  migrations: {
    path: 'dist/migrations', // compiled migrations run from here
    pathTs: 'src/migrations', // new ones are written here
  },
});
