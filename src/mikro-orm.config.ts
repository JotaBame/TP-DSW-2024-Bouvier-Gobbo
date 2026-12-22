// src/mikro-orm.config.ts
import 'dotenv/config';
import { defineConfig } from '@mikro-orm/mysql';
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
});
