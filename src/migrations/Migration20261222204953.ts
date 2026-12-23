import { Migration } from '@mikro-orm/migrations';

export class Migration20261222204953 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table \`alimento\` (\`id\` int unsigned not null auto_increment primary key, \`nombre\` varchar(255) not null, \`marca\` varchar(255) not null, \`presentacion\` varchar(255) null, \`unidad_medida\` varchar(255) not null) default character set utf8mb4 engine = InnoDB;`);

    this.addSql(`create table \`categoria_suscripcion\` (\`id\` int unsigned not null auto_increment primary key, \`nombre\` varchar(255) not null, \`descripcion\` varchar(255) not null) default character set utf8mb4 engine = InnoDB;`);

    this.addSql(`create table \`nutriente\` (\`id\` int unsigned not null auto_increment primary key, \`nombre\` varchar(255) not null, \`unidad_medida\` varchar(255) not null) default character set utf8mb4 engine = InnoDB;`);

    this.addSql(`create table \`alimento_nutriente\` (\`alimento_id\` int unsigned not null, \`nutriente_id\` int unsigned not null, \`cantidad_nutriente\` int not null, primary key (\`alimento_id\`, \`nutriente_id\`)) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`alimento_nutriente\` add index \`alimento_nutriente_alimento_id_index\`(\`alimento_id\`);`);
    this.addSql(`alter table \`alimento_nutriente\` add index \`alimento_nutriente_nutriente_id_index\`(\`nutriente_id\`);`);

    this.addSql(`create table \`precio\` (\`id\` int unsigned not null auto_increment primary key, \`categoria_id\` int unsigned not null, \`valor\` int not null, \`fecha\` datetime not null) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`precio\` add index \`precio_categoria_id_index\`(\`categoria_id\`);`);

    this.addSql(`create table \`suscripcion\` (\`id\` int unsigned not null auto_increment primary key, \`categoria_id\` int unsigned not null, \`usuario_id\` int unsigned not null, \`fecha_suscripcion\` datetime not null, \`fecha_vencimiento\` datetime not null) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`suscripcion\` add unique \`suscripcion_categoria_id_unique\`(\`categoria_id\`);`);
    this.addSql(`alter table \`suscripcion\` add unique \`suscripcion_usuario_id_unique\`(\`usuario_id\`);`);

    this.addSql(`create table \`usuario\` (\`id\` int unsigned not null auto_increment primary key, \`nombre\` varchar(255) not null, \`email\` varchar(255) not null, \`peso\` int not null, \`altura\` int not null, \`fecha_registro\` datetime not null) default character set utf8mb4 engine = InnoDB;`);

    this.addSql(`create table \`receta\` (\`id\` int unsigned not null auto_increment primary key, \`autor_id\` int unsigned not null, \`alimentos_id\` int unsigned not null, \`descripcion\` varchar(255) not null, \`nombre\` varchar(255) not null, \`fecha_modificacion\` datetime not null default CURRENT_TIMESTAMP) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`receta\` add unique \`receta_autor_id_unique\`(\`autor_id\`);`);
    this.addSql(`alter table \`receta\` add index \`receta_alimentos_id_index\`(\`alimentos_id\`);`);

    this.addSql(`create table \`alimento_receta\` (\`id\` int unsigned not null auto_increment primary key, \`alimento_id\` int unsigned not null, \`receta_id\` int unsigned not null, \`cantidad_por_unidad\` int not null) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`alimento_receta\` add unique \`alimento_receta_alimento_id_unique\`(\`alimento_id\`);`);
    this.addSql(`alter table \`alimento_receta\` add index \`alimento_receta_receta_id_index\`(\`receta_id\`);`);

    this.addSql(`create table \`objetivo\` (\`id\` int unsigned not null auto_increment primary key, \`usuario_id\` int unsigned not null, \`recetas_id\` int unsigned not null, \`peso_deseado\` int not null, \`fecha_inicio\` datetime not null, \`fecha_fin\` datetime not null) default character set utf8mb4 engine = InnoDB;`);
    this.addSql(`alter table \`objetivo\` add unique \`objetivo_usuario_id_unique\`(\`usuario_id\`);`);
    this.addSql(`alter table \`objetivo\` add index \`objetivo_recetas_id_index\`(\`recetas_id\`);`);

    this.addSql(`alter table \`alimento_nutriente\` add constraint \`alimento_nutriente_alimento_id_foreign\` foreign key (\`alimento_id\`) references \`alimento\` (\`id\`) on update cascade;`);
    this.addSql(`alter table \`alimento_nutriente\` add constraint \`alimento_nutriente_nutriente_id_foreign\` foreign key (\`nutriente_id\`) references \`nutriente\` (\`id\`) on update cascade;`);

    this.addSql(`alter table \`precio\` add constraint \`precio_categoria_id_foreign\` foreign key (\`categoria_id\`) references \`categoria_suscripcion\` (\`id\`) on update cascade on delete cascade;`);

    this.addSql(`alter table \`suscripcion\` add constraint \`suscripcion_categoria_id_foreign\` foreign key (\`categoria_id\`) references \`categoria_suscripcion\` (\`id\`) on update cascade on delete cascade;`);
    this.addSql(`alter table \`suscripcion\` add constraint \`suscripcion_usuario_id_foreign\` foreign key (\`usuario_id\`) references \`categoria_suscripcion\` (\`id\`) on update cascade on delete cascade;`);

    this.addSql(`alter table \`receta\` add constraint \`receta_autor_id_foreign\` foreign key (\`autor_id\`) references \`usuario\` (\`id\`) on update cascade;`);
    this.addSql(`alter table \`receta\` add constraint \`receta_alimentos_id_foreign\` foreign key (\`alimentos_id\`) references \`alimento_receta\` (\`id\`) on update cascade on delete cascade;`);

    this.addSql(`alter table \`alimento_receta\` add constraint \`alimento_receta_alimento_id_foreign\` foreign key (\`alimento_id\`) references \`alimento\` (\`id\`) on update cascade;`);
    this.addSql(`alter table \`alimento_receta\` add constraint \`alimento_receta_receta_id_foreign\` foreign key (\`receta_id\`) references \`receta\` (\`id\`) on update cascade on delete cascade;`);

    this.addSql(`alter table \`objetivo\` add constraint \`objetivo_usuario_id_foreign\` foreign key (\`usuario_id\`) references \`usuario\` (\`id\`) on update cascade;`);
    this.addSql(`alter table \`objetivo\` add constraint \`objetivo_recetas_id_foreign\` foreign key (\`recetas_id\`) references \`receta\` (\`id\`) on update cascade on delete cascade;`);
  }

}
