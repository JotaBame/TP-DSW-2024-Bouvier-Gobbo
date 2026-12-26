import { Migration } from '@mikro-orm/migrations';

/** Dieta.duracionEnDias: cuántos días piensa seguirla el usuario. Opcional (sin valor, no tiene fin). */
export class Migration20261226020421_duracion_dieta extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table \`dieta\` add \`duracion_en_dias\` int null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table \`dieta\` drop column \`duracion_en_dias\`;`);
  }

}
