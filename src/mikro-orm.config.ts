import 'dotenv/config';
import { defineConfig } from '@mikro-orm/mysql';

export default defineConfig({
  clientUrl: process.env.DATABASE_URL,
  entities: ['dist/**/*.{entity,entidad}.js'], // compiled files
  entitiesTs: ['src/**/*.{entity,entidad}.ts'], // source files
});
