import { Migration } from '@mikro-orm/migrations';

/**
 * dieta.fecha_creacion deja de tener un valor por defecto fijo ('2026-12-23').
 * La fecha la pone la app al crear la dieta (onCreate en dieta.entity.ts).
 */
export class Migration20261223193729_fecha_creacion_sin_default extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table \`dieta\` modify \`fecha_creacion\` date not null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table \`dieta\` modify \`fecha_creacion\` date not null default '2026-12-23';`);
  }

}
