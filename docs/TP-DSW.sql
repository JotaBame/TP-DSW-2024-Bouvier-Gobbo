-- el script se escribe en UTF-8: así el cliente no corrompe los acentos al insertarlos
set names utf8mb4;
create database IF NOT EXISTS tp;
-- utf8mb4 para que los acentos y la ñ se guarden bien (MariaDB usa latin1 por defecto)
alter database tp character set utf8mb4 collate utf8mb4_unicode_ci;
use tp;
create user IF NOT EXISTS dsw@'%' identified by '1234';
grant all privileges on tp.* to dsw@'%';

-- ATENCIÓN: este script deja la base desde cero. Borra las tablas (y sus datos) en orden inverso a sus dependencias.
-- Los nombres de las columnas son iguales a los atributos de las entidades porque los repositorios hacen 'INSERT ... SET ?' con el objeto.
drop table if exists consumos;
drop table if exists suscripciones;
drop table if exists precios;
drop table if exists objetivoReceta;
drop table if exists objetivos;
drop table if exists alimentoReceta;
drop table if exists receta;
drop table if exists alimentoNutriente;
drop table if exists alimento_nutriente;
drop table if exists alimento_categoria;
drop table if exists nutrientes;
drop table if exists nutriente;
drop table if exists alimentos;
drop table if exists categoria;
drop table if exists usuarios;

create table IF NOT EXISTS usuarios (
    id int auto_increment primary key,
    nombre varchar(50) not null,
    tipo varchar(50) not null,
    email varchar(100) not null unique,
    peso float not null check (peso > 0),
    altura float not null check (altura > 0)
    );

insert into usuarios values(1,'Mordecai','grodro pirrorro','mordecai@regularshow.com', 76, 175);
insert into usuarios values(2,'Rigby','Free','rigby@regularshow.com', 58, 160);

-- objetivo de dieta elegido por un usuario (tipo: 'Bajar de peso', 'Mantener peso' o 'Aumentar masa muscular')
create table IF NOT EXISTS objetivos (
    idObjetivo int auto_increment primary key,
    idUsuario int not null,
    tipo varchar(30) not null,
    pesoDeseado float not null check (pesoDeseado > 0),
	fechaInicio date not null,
    fechaFin date not null,
    -- meta de calorías por día para el diario de consumo; si es null la API la estima con el peso del usuario
    caloriasDiarias float null check (caloriasDiarias is null or caloriasDiarias > 0),
    check (fechaFin >= fechaInicio),
    foreign key (idUsuario) references usuarios(id) on delete cascade
    );

    insert into objetivos values(1, 1, 'Bajar de peso', 70, '2026-01-01', '2026-12-31', 2000);

-- 'calorias' son kcal cada 100 unidades (g o ml); nombre + marca no se repiten para poder distinguir el mismo alimento por marca
create table IF NOT EXISTS alimentos (
    id int auto_increment primary key,
    nombre varchar(50) not null,
    marca varchar(50) not null,
    presentacion varchar(255) null,
    unidadMedida varchar(20) not null,
    calorias float not null check (calorias >= 0),
    unique (nombre, marca)
    );

insert into alimentos values(1,'Arandanos','Arcor',null,'gramos', 57);
insert into alimentos values(2,'Yogurt natural','La Serenísima',null,'gramos', 63);
insert into alimentos values(3,'Yogurt natural','Sancor',null,'gramos', 70);
insert into alimentos values(4,'Avena arrollada','Quaker',null,'gramos', 389);
insert into alimentos values(5,'Banana','Ecuador',null,'gramos', 89);
insert into alimentos values(6,'Manzana roja','Río Negro',null,'gramos', 52);
insert into alimentos values(7,'Frutilla','Coronda',null,'gramos', 32);
insert into alimentos values(8,'Pechuga de pollo','Granja del Sol',null,'gramos', 165);
insert into alimentos values(9,'Arroz blanco','Gallo',null,'gramos', 360);
insert into alimentos values(10,'Leche entera','La Serenísima',null,'mililitros', 61);
insert into alimentos values(11,'Huevo','Las Marías',null,'gramos', 155);
insert into alimentos values(12,'Miel','Campo Azul',null,'gramos', 304);

-- categoría de suscripción (membresía)
create table IF NOT EXISTS categoria (
    id int auto_increment primary key,
    nombre varchar(50) not null unique,
    descripcion varchar(255) not null
);

insert into categoria values(1,'Premium','Listado de micronutrientes por alimento y sugerencias de dieta');
insert into categoria values(2,'Deluxe','Todos los beneficios de Premium más seguimiento mensual de calorías');

-- historial de precios de cada categoría: rige el de fechaDesde más reciente que ya empezó
create table IF NOT EXISTS precios (
    id int auto_increment primary key,
    idCategoria int not null,
    valor decimal(10,2) not null check (valor >= 0),
    fechaDesde date not null,
    unique (idCategoria, fechaDesde),
    foreign key (idCategoria) references categoria(id) on delete cascade
);

insert into precios values(1, 1, 3500, '2025-01-01');
insert into precios values(2, 1, 4500, '2026-01-01');
insert into precios values(3, 2, 7000, '2025-01-01');

-- membresía paga de un usuario; monto = precio vigente de la categoría al suscribirse
create table IF NOT EXISTS suscripciones (
    id int auto_increment primary key,
    idUsuario int not null,
    idCategoria int not null,
    fechaInicio date not null,
    fechaFin date not null,
    monto decimal(10,2) not null check (monto >= 0),
    check (fechaFin >= fechaInicio),
    foreign key (idUsuario) references usuarios(id) on delete cascade,
    foreign key (idCategoria) references categoria(id)
);

create table IF NOT EXISTS receta (
    id int auto_increment primary key,
    nombre varchar(50) not null,
    Descripcion text not null,
    idAutor int not null,
    foreign key (idAutor) references usuarios(id)
);

insert into receta values(1,'Ensalada de frutas','Una deliciosa ensalada de frutas frescas. Cortar la banana, la manzana y las frutillas en cubos, sumar los arándanos y servir con un hilo de miel.',1);
insert into receta values(2,'Avena con yogurt','Desayuno rápido: mezclar la avena con el yogurt, dejar reposar 5 minutos y coronar con arándanos.',2);

create table IF NOT EXISTS nutrientes (
    id int auto_increment primary key,
    nombre varchar(50) not null unique,
    unidadMedida varchar(20) not null
);

insert into nutrientes values(1,'Proteínas','gramos');
insert into nutrientes values(2,'Carbohidratos','gramos');
insert into nutrientes values(3,'Grasas','gramos');
insert into nutrientes values(4,'Fibra','gramos');
insert into nutrientes values(5,'Vitamina C','miligramos');
insert into nutrientes values(6,'Calcio','miligramos');
insert into nutrientes values(7,'Hierro','miligramos');

-- valor nutricional: cantidad del nutriente cada 100 g / ml del alimento
create table IF NOT EXISTS alimentoNutriente (
    id int auto_increment primary key,
    idAlimento int not null,
    idNutriente int not null,
    cantidad float not null check (cantidad >= 0),
    unique (idAlimento, idNutriente),
    foreign key (idAlimento) references alimentos(id) on delete cascade,
    foreign key (idNutriente) references nutrientes(id)
);

insert into alimentoNutriente (idAlimento, idNutriente, cantidad) values
    (1,1,0.7),(1,2,14.5),(1,3,0.3),(1,4,2.4),(1,5,9.7),
    (2,1,3.5),(2,2,4.7),(2,3,3.3),(2,6,121),
    (3,1,3.2),(3,2,7.0),(3,3,3.0),(3,6,110),
    (4,1,13.2),(4,2,66.3),(4,3,6.9),(4,4,10.1),(4,7,4.3),
    (5,1,1.1),(5,2,22.8),(5,3,0.3),(5,4,2.6),(5,5,8.7),
    (6,1,0.3),(6,2,13.8),(6,4,2.4),(6,5,4.6),
    (7,1,0.7),(7,2,7.7),(7,4,2.0),(7,5,58.8),
    (8,1,31.0),(8,3,3.6),(8,7,1.0),
    (9,1,6.7),(9,2,79.0),(9,3,0.6),
    (10,1,3.2),(10,2,4.8),(10,3,3.3),(10,6,113),
    (11,1,12.6),(11,2,1.1),(11,3,10.6),(11,7,1.8),
    (12,2,82.4),(12,1,0.3);

-- alimento que forma parte de una receta; cantidadPorUnidad está en la unidad de medida del alimento
create table IF NOT EXISTS alimentoReceta (
    id int auto_increment primary key,
    idAlimento int not null,
    idRecetaAsociada int not null,
    cantidadPorUnidad float not null check (cantidadPorUnidad > 0),
    unique (idAlimento, idRecetaAsociada),
    foreign key (idAlimento) references alimentos(id),
    foreign key (idRecetaAsociada) references receta(id) on delete cascade
);

insert into alimentoReceta (idAlimento, idRecetaAsociada, cantidadPorUnidad) values
    (5,1,120),(6,1,150),(7,1,100),(1,1,50),(12,1,15),
    (4,2,40),(2,2,200),(1,2,30);

-- recetas elegidas para seguir un objetivo
create table IF NOT EXISTS objetivoReceta (
    id int auto_increment primary key,
    idObjetivo int not null,
    idReceta int not null,
    unique (idObjetivo, idReceta),
    foreign key (idObjetivo) references objetivos(idObjetivo) on delete cascade,
    foreign key (idReceta) references receta(id) on delete cascade
);

insert into objetivoReceta (idObjetivo, idReceta) values (1,1);

-- diario de consumo: lo que comió cada usuario cada día, un alimento (cantidad en su unidad de medida)
-- o una receta (cantidad = cuántas veces la receta, 1 es la receta entera); nunca los dos a la vez
create table IF NOT EXISTS consumos (
    id int auto_increment primary key,
    idUsuario int not null,
    fecha date not null,
    momento varchar(20) not null,
    idAlimento int null,
    idReceta int null,
    cantidad float not null check (cantidad > 0),
    check ((idAlimento is null) <> (idReceta is null)),
    index (idUsuario, fecha),
    foreign key (idUsuario) references usuarios(id) on delete cascade,
    foreign key (idAlimento) references alimentos(id),
    foreign key (idReceta) references receta(id)
);

-- datos de ejemplo relativos a hoy, para que el diario siempre tenga días recientes para mostrar
insert into consumos (idUsuario, fecha, momento, idAlimento, idReceta, cantidad) values
    (1, curdate(), 'Desayuno', null, 2, 1),
    (1, curdate(), 'Almuerzo', 8, null, 200),
    (1, curdate(), 'Almuerzo', 9, null, 80),
    (1, curdate() - interval 1 day, 'Desayuno', 10, null, 250),
    (1, curdate() - interval 1 day, 'Desayuno', 4, null, 50),
    (1, curdate() - interval 1 day, 'Almuerzo', 8, null, 200),
    (1, curdate() - interval 1 day, 'Almuerzo', 9, null, 100),
    (1, curdate() - interval 1 day, 'Merienda', null, 1, 1),
    (1, curdate() - interval 1 day, 'Cena', 11, null, 150),
    (1, curdate() - interval 2 day, 'Desayuno', null, 2, 1),
    (1, curdate() - interval 2 day, 'Almuerzo', 8, null, 250),
    (1, curdate() - interval 2 day, 'Almuerzo', 9, null, 100),
    (1, curdate() - interval 2 day, 'Cena', 11, null, 200),
    (1, curdate() - interval 2 day, 'Colación', 5, null, 120),
    (1, curdate() - interval 4 day, 'Almuerzo', 8, null, 200),
    (1, curdate() - interval 4 day, 'Cena', null, 1, 1.5),
    (2, curdate(), 'Desayuno', 2, null, 200);
