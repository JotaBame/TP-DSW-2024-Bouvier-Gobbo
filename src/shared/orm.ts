import 'dotenv/config';
import { MikroORM } from '@mikro-orm/core';
import { MySqlDriver } from '@mikro-orm/mysql';
import { SqlHighlighter } from '@mikro-orm/sql-highlighter';

export const orm = await MikroORM.init({
  driver: MySqlDriver,
  entities: ['dist/**/*.entidad.js'], // compiled files
  entitiesTs: ['src/**/*.entidad.ts'], // source files
  clientUrl: process.env.DATABASE_URL,
  highlighter: new SqlHighlighter(),
  debug: process.env.NODE_ENV !== 'production', // logs SQL queries outside production
  schemaGenerator: {
    disableForeignKeys: true,
    createForeignKeyConstraints: true,
    ignoreSchema: [],
  },
});

export const syncSchema = async () => {
  await orm.schema.updateSchema({ safe: true }); // true = never drop tables or columns); // changes your tables to match the entities
};
