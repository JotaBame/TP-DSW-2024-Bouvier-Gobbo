import { Migration } from '@mikro-orm/migrations';

/**
 * Modelo de dominio nuevo (diciembre 2026): TipoAlimento y sus variedades (Alimento), nutriente_alimento,
 * historialPesoUsuario, SeguimientoDiario, Usuario.esAdmin y dieta_actual, y los códigos para compartir.
 * No convierte datos viejos: se corre sobre una base vacía y después el seeder.
 */

export class Migration20261226013351_modelo_nuevo extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table \`tipo_alimento\` (\`id\` int unsigned not null auto_increment primary key, \`nombre\` varchar(100) not null, \`unidad_medida\` enum('g', 'ml', 'unidad') not null, \`porcion_referencia\` numeric(7,2) not null, \`es_vegetariano\` tinyint(1) not null default false, \`es_vegano\` tinyint(1) not null default false, \`activo\` tinyint(1) not null default true) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`tipo_alimento\` add unique \`tipo_alimento_nombre_unique\`(\`nombre\`);`);

    this.addSql(`create table \`nutriente_alimento\` (\`alimento_id\` int unsigned not null, \`nutriente_id\` int unsigned not null, \`cantidad_por100g\` numeric(9,3) not null, primary key (\`alimento_id\`, \`nutriente_id\`)) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`nutriente_alimento\` add index \`nutriente_alimento_alimento_id_index\`(\`alimento_id\`);`);
    this.addSql(`alter table \`nutriente_alimento\` add index \`nutriente_alimento_nutriente_id_index\`(\`nutriente_id\`);`);

    this.addSql(`create table \`historial_peso_usuario\` (\`id\` int unsigned not null auto_increment primary key, \`usuario_id\` int unsigned not null, \`fecha\` date not null, \`peso\` numeric(5,2) not null) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`historial_peso_usuario\` add index \`historial_peso_usuario_usuario_id_index\`(\`usuario_id\`);`);

    this.addSql(`create table \`seguimiento_diario\` (\`id\` int unsigned not null auto_increment primary key, \`comida_dieta_id\` int unsigned not null, \`fecha_hora\` datetime not null, \`estado\` enum('pendiente', 'cumplido', 'omitido') not null default 'pendiente') default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`seguimiento_diario\` add index \`seguimiento_diario_comida_dieta_id_index\`(\`comida_dieta_id\`);`);
    this.addSql(`alter table \`seguimiento_diario\` add unique \`seguimiento_diario_comida_dieta_id_fecha_hora_unique\`(\`comida_dieta_id\`, \`fecha_hora\`);`);

    this.addSql(`alter table \`nutriente_alimento\` add constraint \`nutriente_alimento_alimento_id_foreign\` foreign key (\`alimento_id\`) references \`alimento\` (\`id\`) on update cascade on delete cascade;`);
    this.addSql(`alter table \`nutriente_alimento\` add constraint \`nutriente_alimento_nutriente_id_foreign\` foreign key (\`nutriente_id\`) references \`nutriente\` (\`id\`) on update cascade on delete restrict;`);

    this.addSql(`alter table \`historial_peso_usuario\` add constraint \`historial_peso_usuario_usuario_id_foreign\` foreign key (\`usuario_id\`) references \`usuario\` (\`id\`) on update cascade on delete cascade;`);

    this.addSql(`alter table \`seguimiento_diario\` add constraint \`seguimiento_diario_comida_dieta_id_foreign\` foreign key (\`comida_dieta_id\`) references \`comida_dieta\` (\`id\`) on update cascade on delete cascade;`);

    this.addSql(`drop table if exists \`alimento_nutriente\`;`);

    this.addSql(`alter table \`alimento\` drop column \`marca\`, drop column \`unidad_medida\`, drop column \`es_vegetariano\`, drop column \`es_vegano\`;`);

    this.addSql(`alter table \`alimento\` add \`tipo_alimento_id\` int unsigned not null;`);
    this.addSql(`alter table \`alimento\` add constraint \`alimento_tipo_alimento_id_foreign\` foreign key (\`tipo_alimento_id\`) references \`tipo_alimento\` (\`id\`) on update cascade on delete cascade;`);
    this.addSql(`alter table \`alimento\` change \`nombre\` \`variedad\` varchar(100) not null;`);
    this.addSql(`alter table \`alimento\` change \`kcal_cada100g\` \`kcal_por100g\` int not null;`);
    this.addSql(`alter table \`alimento\` add index \`alimento_tipo_alimento_id_index\`(\`tipo_alimento_id\`);`);

    this.addSql(`alter table \`usuario\` drop column \`rol\`, drop column \`peso\`;`);

    this.addSql(`alter table \`usuario\` add \`es_admin\` tinyint(1) not null default false, add \`dieta_actual_id\` int unsigned null;`);
    this.addSql(`alter table \`usuario\` add constraint \`usuario_dieta_actual_id_foreign\` foreign key (\`dieta_actual_id\`) references \`dieta\` (\`id\`) on update cascade on delete set null;`);
    this.addSql(`alter table \`usuario\` add index \`usuario_dieta_actual_id_index\`(\`dieta_actual_id\`);`);

    this.addSql(`alter table \`dieta\` drop column \`seleccionada\`;`);

    this.addSql(`alter table \`dieta\` add \`codigo_compartir\` varchar(8) not null;`);
    this.addSql(`alter table \`dieta\` add unique \`dieta_codigo_compartir_unique\`(\`codigo_compartir\`);`);

    this.addSql(`alter table \`comida\` add \`codigo_compartir\` varchar(8) not null;`);
    this.addSql(`alter table \`comida\` add unique \`comida_codigo_compartir_unique\`(\`codigo_compartir\`);`);

    this.addSql(`alter table \`comida_dieta\` drop column \`consumida\`;`);

    this.addSql(`alter table \`alimento_comida\` change \`cantidad_unidad\` \`cantidad_alimento\` numeric(8,2) not null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table \`alimento\` drop foreign key \`alimento_tipo_alimento_id_foreign\`;`);

    this.addSql(`create table \`alimento_nutriente\` (\`alimento_id\` int unsigned not null, \`nutriente_id\` int unsigned not null, \`cantidad_cada100g\` numeric(9,3) not null, primary key (\`alimento_id\`, \`nutriente_id\`)) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`alimento_nutriente\` add index \`alimento_nutriente_alimento_id_index\`(\`alimento_id\`);`);
    this.addSql(`alter table \`alimento_nutriente\` add index \`alimento_nutriente_nutriente_id_index\`(\`nutriente_id\`);`);

    this.addSql(`alter table \`alimento_nutriente\` add constraint \`alimento_nutriente_alimento_id_foreign\` foreign key (\`alimento_id\`) references \`alimento\` (\`id\`) on update cascade on delete cascade;`);
    this.addSql(`alter table \`alimento_nutriente\` add constraint \`alimento_nutriente_nutriente_id_foreign\` foreign key (\`nutriente_id\`) references \`nutriente\` (\`id\`) on update cascade on delete restrict;`);

    this.addSql(`drop table if exists \`tipo_alimento\`;`);

    this.addSql(`drop table if exists \`nutriente_alimento\`;`);

    this.addSql(`drop table if exists \`historial_peso_usuario\`;`);

    this.addSql(`drop table if exists \`seguimiento_diario\`;`);

    this.addSql(`alter table \`usuario\` drop foreign key \`usuario_dieta_actual_id_foreign\`;`);

    this.addSql(`alter table \`alimento\` drop index \`alimento_tipo_alimento_id_index\`;`);
    this.addSql(`alter table \`alimento\` drop column \`tipo_alimento_id\`;`);

    this.addSql(`alter table \`alimento\` add \`marca\` varchar(80) not null, add \`unidad_medida\` enum('g', 'ml', 'unidad') not null, add \`es_vegetariano\` tinyint(1) not null default false, add \`es_vegano\` tinyint(1) not null default false;`);
    this.addSql(`alter table \`alimento\` change \`variedad\` \`nombre\` varchar(100) not null;`);
    this.addSql(`alter table \`alimento\` change \`kcal_por100g\` \`kcal_cada100g\` int not null;`);

    this.addSql(`alter table \`usuario\` drop index \`usuario_dieta_actual_id_index\`;`);
    this.addSql(`alter table \`usuario\` drop column \`es_admin\`, drop column \`dieta_actual_id\`;`);

    this.addSql(`alter table \`usuario\` add \`rol\` enum('admin', 'usuario') not null default 'usuario', add \`peso\` numeric(5,2) not null;`);

    this.addSql(`alter table \`dieta\` drop index \`dieta_codigo_compartir_unique\`;`);
    this.addSql(`alter table \`dieta\` drop column \`codigo_compartir\`;`);

    this.addSql(`alter table \`dieta\` add \`seleccionada\` tinyint(1) not null default false;`);

    this.addSql(`alter table \`comida\` drop index \`comida_codigo_compartir_unique\`;`);
    this.addSql(`alter table \`comida\` drop column \`codigo_compartir\`;`);

    this.addSql(`alter table \`comida_dieta\` add \`consumida\` tinyint(1) not null default false;`);

    this.addSql(`alter table \`alimento_comida\` change \`cantidad_alimento\` \`cantidad_unidad\` numeric(8,2) not null;`);
  }

}
