import { Migration } from '@mikro-orm/migrations';

const DIAS = `'domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'`;

/**
 * SeguimientoDiario pasa a llamarse SeguimientoComida (modelo de dominio del 29/12) y guarda su propio
 * día y horario. Se renombra la tabla, así no se pierden los seguimientos que ya había: su día y horario
 * se completan con su fechaHora (DAYOFWEEK da 1 para el domingo, igual que el orden de DIAS).
 */
export class Migration20261230152032_seguimiento_comida extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table \`seguimiento_diario\` drop foreign key \`seguimiento_diario_comida_dieta_id_foreign\`;`);
    this.addSql(`rename table \`seguimiento_diario\` to \`seguimiento_comida\`;`);
    this.addSql(`alter table \`seguimiento_comida\` rename index \`seguimiento_diario_comida_dieta_id_index\` to \`seguimiento_comida_comida_dieta_id_index\`;`);
    this.addSql(`alter table \`seguimiento_comida\` rename index \`seguimiento_diario_comida_dieta_id_fecha_hora_unique\` to \`seguimiento_comida_comida_dieta_id_fecha_hora_unique\`;`);

    this.addSql(`alter table \`seguimiento_comida\` add \`dia_semana\` enum(${DIAS}) null after \`fecha_hora\`, add \`horario\` varchar(5) null after \`dia_semana\`;`);
    this.addSql(`update \`seguimiento_comida\` set \`dia_semana\` = elt(dayofweek(\`fecha_hora\`), ${DIAS}), \`horario\` = date_format(\`fecha_hora\`, '%H:%i');`);
    this.addSql(`alter table \`seguimiento_comida\` modify \`dia_semana\` enum(${DIAS}) not null, modify \`horario\` varchar(5) not null;`);

    this.addSql(`alter table \`seguimiento_comida\` add constraint \`seguimiento_comida_comida_dieta_id_foreign\` foreign key (\`comida_dieta_id\`) references \`comida_dieta\` (\`id\`) on update cascade on delete cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table \`seguimiento_comida\` drop foreign key \`seguimiento_comida_comida_dieta_id_foreign\`;`);
    this.addSql(`alter table \`seguimiento_comida\` drop column \`dia_semana\`, drop column \`horario\`;`);
    this.addSql(`alter table \`seguimiento_comida\` rename index \`seguimiento_comida_comida_dieta_id_index\` to \`seguimiento_diario_comida_dieta_id_index\`;`);
    this.addSql(`alter table \`seguimiento_comida\` rename index \`seguimiento_comida_comida_dieta_id_fecha_hora_unique\` to \`seguimiento_diario_comida_dieta_id_fecha_hora_unique\`;`);
    this.addSql(`rename table \`seguimiento_comida\` to \`seguimiento_diario\`;`);
    this.addSql(`alter table \`seguimiento_diario\` add constraint \`seguimiento_diario_comida_dieta_id_foreign\` foreign key (\`comida_dieta_id\`) references \`comida_dieta\` (\`id\`) on update cascade on delete cascade;`);
  }

}
