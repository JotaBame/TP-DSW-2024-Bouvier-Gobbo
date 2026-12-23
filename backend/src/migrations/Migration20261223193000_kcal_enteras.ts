import { Migration } from '@mikro-orm/migrations';

/** kcalCada100g pasa de decimal(7,2) a entero: las calorías no llevan decimales. */
export class Migration20261223193000_kcal_enteras extends Migration {

  override async up(): Promise<void> {
    // Redondea los valores que ya estaban cargados antes de cambiar el tipo.
    this.addSql(`update \`alimento\` set \`kcal_cada100g\` = round(\`kcal_cada100g\`);`);
    this.addSql(`alter table \`alimento\` modify \`kcal_cada100g\` int not null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table \`alimento\` modify \`kcal_cada100g\` numeric(7,2) not null;`);
  }

}
