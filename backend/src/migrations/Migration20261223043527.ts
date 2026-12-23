import { Migration } from '@mikro-orm/migrations';

export class Migration20261223043527 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table \`alimento\` (\`id\` int unsigned not null auto_increment primary key, \`creado_en\` datetime not null, \`actualizado_en\` datetime not null, \`nombre\` varchar(100) not null, \`marca\` varchar(80) not null, \`unidad_medida\` enum('g', 'ml', 'unidad') not null, \`kcal_por_base\` numeric(7,2) not null, \`es_vegetariano\` tinyint(1) not null default false, \`es_vegano\` tinyint(1) not null default false, \`imagen_url\` varchar(500) null, \`activo\` tinyint(1) not null default true) default character set utf8mb4 engine = InnoDB;`);

    this.addSql(`create table \`nutriente\` (\`id\` int unsigned not null auto_increment primary key, \`creado_en\` datetime not null, \`actualizado_en\` datetime not null, \`nombre\` varchar(60) not null, \`unidad_medida\` varchar(10) not null, \`tipo\` enum('macro', 'micro') not null) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`nutriente\` add unique \`nutriente_nombre_unique\`(\`nombre\`);`);

    this.addSql(`create table \`alimento_nutriente\` (\`alimento_id\` int unsigned not null, \`nutriente_id\` int unsigned not null, \`cantidad_por_base\` numeric(9,3) not null, primary key (\`alimento_id\`, \`nutriente_id\`)) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`alimento_nutriente\` add index \`alimento_nutriente_alimento_id_index\`(\`alimento_id\`);`);
    this.addSql(`alter table \`alimento_nutriente\` add index \`alimento_nutriente_nutriente_id_index\`(\`nutriente_id\`);`);

    this.addSql(`create table \`usuario\` (\`id\` int unsigned not null auto_increment primary key, \`creado_en\` datetime not null, \`actualizado_en\` datetime not null, \`nombres\` varchar(80) not null, \`apellido\` varchar(80) not null, \`email\` varchar(160) not null, \`password_hash\` varchar(100) not null, \`rol\` enum('admin', 'usuario') not null default 'usuario', \`sexo\` enum('masculino', 'femenino') not null, \`nivel_actividad\` enum('sedentario', 'ligero', 'moderado', 'intenso', 'muy_intenso') not null, \`peso\` numeric(5,2) not null, \`altura\` int not null, \`fecha_nacimiento\` date not null) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`usuario\` add unique \`usuario_email_unique\`(\`email\`);`);

    this.addSql(`create table \`dieta\` (\`id\` int unsigned not null auto_increment primary key, \`creado_en\` datetime not null, \`actualizado_en\` datetime not null, \`nombre\` varchar(100) not null, \`fecha_inicio\` date not null, \`peso_objetivo\` numeric(5,2) null, \`objetivo\` varchar(200) null, \`usuario_id\` int unsigned not null) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`dieta\` add index \`dieta_usuario_id_index\`(\`usuario_id\`);`);

    this.addSql(`create table \`comida\` (\`id\` int unsigned not null auto_increment primary key, \`creado_en\` datetime not null, \`actualizado_en\` datetime not null, \`nombre\` varchar(100) not null, \`descripcion\` text null, \`usuario_id\` int unsigned not null) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`comida\` add index \`comida_usuario_id_index\`(\`usuario_id\`);`);

    this.addSql(`create table \`comida_dieta\` (\`id\` int unsigned not null auto_increment primary key, \`creado_en\` datetime not null, \`actualizado_en\` datetime not null, \`dieta_id\` int unsigned not null, \`comida_id\` int unsigned not null, \`dia_semana\` enum('domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado') not null, \`hora_aproximada\` varchar(5) not null) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`comida_dieta\` add index \`comida_dieta_dieta_id_index\`(\`dieta_id\`);`);
    this.addSql(`alter table \`comida_dieta\` add index \`comida_dieta_comida_id_index\`(\`comida_id\`);`);

    this.addSql(`create table \`registro_comida\` (\`id\` int unsigned not null auto_increment primary key, \`creado_en\` datetime not null, \`actualizado_en\` datetime not null, \`comida_dieta_id\` int unsigned not null, \`fecha\` date not null) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`registro_comida\` add index \`registro_comida_comida_dieta_id_index\`(\`comida_dieta_id\`);`);
    this.addSql(`alter table \`registro_comida\` add unique \`registro_comida_comida_dieta_id_fecha_unique\`(\`comida_dieta_id\`, \`fecha\`);`);

    this.addSql(`create table \`comida_alimento\` (\`comida_id\` int unsigned not null, \`alimento_id\` int unsigned not null, \`cantidad\` numeric(8,2) not null, primary key (\`comida_id\`, \`alimento_id\`)) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`comida_alimento\` add index \`comida_alimento_comida_id_index\`(\`comida_id\`);`);
    this.addSql(`alter table \`comida_alimento\` add index \`comida_alimento_alimento_id_index\`(\`alimento_id\`);`);

    this.addSql(`alter table \`alimento_nutriente\` add constraint \`alimento_nutriente_alimento_id_foreign\` foreign key (\`alimento_id\`) references \`alimento\` (\`id\`) on update cascade on delete cascade;`);
    this.addSql(`alter table \`alimento_nutriente\` add constraint \`alimento_nutriente_nutriente_id_foreign\` foreign key (\`nutriente_id\`) references \`nutriente\` (\`id\`) on update cascade on delete restrict;`);

    this.addSql(`alter table \`dieta\` add constraint \`dieta_usuario_id_foreign\` foreign key (\`usuario_id\`) references \`usuario\` (\`id\`) on update cascade on delete cascade;`);

    this.addSql(`alter table \`comida\` add constraint \`comida_usuario_id_foreign\` foreign key (\`usuario_id\`) references \`usuario\` (\`id\`) on update cascade on delete cascade;`);

    this.addSql(`alter table \`comida_dieta\` add constraint \`comida_dieta_dieta_id_foreign\` foreign key (\`dieta_id\`) references \`dieta\` (\`id\`) on update cascade on delete cascade;`);
    this.addSql(`alter table \`comida_dieta\` add constraint \`comida_dieta_comida_id_foreign\` foreign key (\`comida_id\`) references \`comida\` (\`id\`) on update cascade on delete restrict;`);

    this.addSql(`alter table \`registro_comida\` add constraint \`registro_comida_comida_dieta_id_foreign\` foreign key (\`comida_dieta_id\`) references \`comida_dieta\` (\`id\`) on update cascade on delete cascade;`);

    this.addSql(`alter table \`comida_alimento\` add constraint \`comida_alimento_comida_id_foreign\` foreign key (\`comida_id\`) references \`comida\` (\`id\`) on update cascade on delete cascade;`);
    this.addSql(`alter table \`comida_alimento\` add constraint \`comida_alimento_alimento_id_foreign\` foreign key (\`alimento_id\`) references \`alimento\` (\`id\`) on update cascade on delete restrict;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table \`alimento_nutriente\` drop foreign key \`alimento_nutriente_alimento_id_foreign\`;`);

    this.addSql(`alter table \`comida_alimento\` drop foreign key \`comida_alimento_alimento_id_foreign\`;`);

    this.addSql(`alter table \`alimento_nutriente\` drop foreign key \`alimento_nutriente_nutriente_id_foreign\`;`);

    this.addSql(`alter table \`dieta\` drop foreign key \`dieta_usuario_id_foreign\`;`);

    this.addSql(`alter table \`comida\` drop foreign key \`comida_usuario_id_foreign\`;`);

    this.addSql(`alter table \`comida_dieta\` drop foreign key \`comida_dieta_dieta_id_foreign\`;`);

    this.addSql(`alter table \`comida_dieta\` drop foreign key \`comida_dieta_comida_id_foreign\`;`);

    this.addSql(`alter table \`comida_alimento\` drop foreign key \`comida_alimento_comida_id_foreign\`;`);

    this.addSql(`alter table \`registro_comida\` drop foreign key \`registro_comida_comida_dieta_id_foreign\`;`);

    this.addSql(`drop table if exists \`alimento\`;`);

    this.addSql(`drop table if exists \`nutriente\`;`);

    this.addSql(`drop table if exists \`alimento_nutriente\`;`);

    this.addSql(`drop table if exists \`usuario\`;`);

    this.addSql(`drop table if exists \`dieta\`;`);

    this.addSql(`drop table if exists \`comida\`;`);

    this.addSql(`drop table if exists \`comida_dieta\`;`);

    this.addSql(`drop table if exists \`registro_comida\`;`);

    this.addSql(`drop table if exists \`comida_alimento\`;`);
  }

}
