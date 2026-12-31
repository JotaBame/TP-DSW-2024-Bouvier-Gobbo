import { Migration } from '@mikro-orm/migrations';

/**
 * Comida y Dieta ya no guardan codigoCompartir: el código se arma con su contenido (ver shared/codigo-compartir.ts).
 * Al volver atrás, la columna vuelve vacía (los códigos viejos no se pueden recuperar).
 */
export class Migration20261230151724_codigo_compartir_sin_guardar extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table \`dieta\` drop index \`dieta_codigo_compartir_unique\`;`);
    this.addSql(`alter table \`dieta\` drop column \`codigo_compartir\`;`);

    this.addSql(`alter table \`comida\` drop index \`comida_codigo_compartir_unique\`;`);
    this.addSql(`alter table \`comida\` drop column \`codigo_compartir\`;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table \`dieta\` add \`codigo_compartir\` varchar(8) null;`);
    this.addSql(`alter table \`dieta\` add unique \`dieta_codigo_compartir_unique\`(\`codigo_compartir\`);`);

    this.addSql(`alter table \`comida\` add \`codigo_compartir\` varchar(8) null;`);
    this.addSql(`alter table \`comida\` add unique \`comida_codigo_compartir_unique\`(\`codigo_compartir\`);`);
  }

}
