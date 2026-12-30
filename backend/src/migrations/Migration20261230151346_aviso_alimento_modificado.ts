import { Migration } from '@mikro-orm/migrations';

/** alimento_comida.alimentoModificado: el admin cambió el alimento y el usuario todavía no abrió la comida. */
export class Migration20261230151346_aviso_alimento_modificado extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table \`alimento_comida\` add \`alimento_modificado\` tinyint(1) not null default false;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table \`alimento_comida\` drop column \`alimento_modificado\`;`);
  }

}
