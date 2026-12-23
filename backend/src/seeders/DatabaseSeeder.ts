// Seeder principal: carga los datos demo en orden (primero el catálogo, después los usuarios).
// Se corre con: pnpm --filter backend seeder:run
import type { EntityManager } from '@mikro-orm/core';
import { Seeder } from '@mikro-orm/seeder';
import { CatalogoSeeder } from './CatalogoSeeder.js';
import { UsuariosDemoSeeder } from './UsuariosDemoSeeder.js';

export class DatabaseSeeder extends Seeder {
  run(em: EntityManager): Promise<void> {
    return this.call(em, [CatalogoSeeder, UsuariosDemoSeeder]);
  }
}
