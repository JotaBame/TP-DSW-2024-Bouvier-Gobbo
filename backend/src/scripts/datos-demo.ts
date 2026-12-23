// Carga datos de ejemplo para probar la app: nutrientes, alimentos y dos usuarios demo,
// cada uno con sus comidas y una dieta:
//   - Volumen: las mismas cuatro comidas todos los días, más snacks que cambian según el día.
//   - Definición: un menú distinto cada día de la semana.
// Los valores nutricionales son aproximados (solo para demo).
// Se puede correr varias veces: lo que ya existe no se duplica.
import 'dotenv/config';
import type { EntityManager } from '@mikro-orm/core';
import { iniciarOrm, cerrarOrm, orm } from '../shared/db/orm.js';
import { conContexto } from '../shared/db/con-contexto.js';
import { Nutriente, TipoNutriente } from '../modules/nutriente/nutriente.entity.js';
import { Alimento, UnidadAlimento } from '../modules/alimento/alimento.entity.js';
import { AlimentoNutriente } from '../modules/alimento/alimento-nutriente.entity.js';
import { NivelActividad, Rol, Sexo, Usuario } from '../modules/usuario/usuario.entity.js';
import { Comida } from '../modules/comida/comida.entity.js';
import { AlimentoComida } from '../modules/comida/alimento-comida.entity.js';
import { Dieta } from '../modules/dieta/dieta.entity.js';
import { ComidaDieta, DiaSemana } from '../modules/dieta/comida-dieta.entity.js';
import { crearUsuario } from '../modules/usuario/usuario.service.js';

// ---------- Nutrientes ----------

interface NutrienteDemo {
  nombre: string;
  unidadMedida: string;
  tipo: TipoNutriente;
}

const NUTRIENTES: NutrienteDemo[] = [
  { nombre: 'Proteínas', unidadMedida: 'g', tipo: TipoNutriente.MACRO },
  { nombre: 'Carbohidratos', unidadMedida: 'g', tipo: TipoNutriente.MACRO },
  { nombre: 'Grasas', unidadMedida: 'g', tipo: TipoNutriente.MACRO },
  { nombre: 'Fibra', unidadMedida: 'g', tipo: TipoNutriente.MACRO },
  { nombre: 'Calcio', unidadMedida: 'mg', tipo: TipoNutriente.MICRO },
  { nombre: 'Hierro', unidadMedida: 'mg', tipo: TipoNutriente.MICRO },
  { nombre: 'Vitamina C', unidadMedida: 'mg', tipo: TipoNutriente.MICRO },
  { nombre: 'Potasio', unidadMedida: 'mg', tipo: TipoNutriente.MICRO },
];

// ---------- Alimentos ----------

interface AlimentoDemo {
  nombre: string;
  marca: string;
  unidadMedida: UnidadAlimento;
  /** Cada 100 g, cada 100 ml o por unidad, según unidadMedida. */
  kcalCada100g: number;
  esVegetariano: boolean;
  esVegano: boolean;
  /** Nombre del nutriente y su cantidad, con la misma base que kcalCada100g. */
  nutrientes: Record<string, number>;
}

const { GRAMO, MILILITRO, UNIDAD } = UnidadAlimento;

const ALIMENTOS: AlimentoDemo[] = [
  { nombre: 'Avena arrollada', marca: 'Quaker', unidadMedida: GRAMO, kcalCada100g: 389, esVegetariano: true, esVegano: true, nutrientes: { Proteínas: 16.9, Carbohidratos: 66.3, Grasas: 6.9, Fibra: 10.6, Hierro: 4.7 } },
  { nombre: 'Leche descremada', marca: 'La Serenísima', unidadMedida: MILILITRO, kcalCada100g: 35, esVegetariano: true, esVegano: false, nutrientes: { Proteínas: 3.4, Carbohidratos: 5, Grasas: 0.1, Calcio: 125 } },
  { nombre: 'Huevo', marca: 'Genérico', unidadMedida: UNIDAD, kcalCada100g: 72, esVegetariano: true, esVegano: false, nutrientes: { Proteínas: 6.3, Grasas: 4.8, Hierro: 0.9 } },
  { nombre: 'Banana', marca: 'Genérico', unidadMedida: GRAMO, kcalCada100g: 89, esVegetariano: true, esVegano: true, nutrientes: { Proteínas: 1.1, Carbohidratos: 22.8, Fibra: 2.6, Potasio: 358, 'Vitamina C': 8.7 } },
  { nombre: 'Pechuga de pollo', marca: 'Genérico', unidadMedida: GRAMO, kcalCada100g: 165, esVegetariano: false, esVegano: false, nutrientes: { Proteínas: 31, Grasas: 3.6 } },
  { nombre: 'Arroz blanco cocido', marca: 'Gallo', unidadMedida: GRAMO, kcalCada100g: 130, esVegetariano: true, esVegano: true, nutrientes: { Proteínas: 2.7, Carbohidratos: 28.2, Grasas: 0.3 } },
  { nombre: 'Lentejas cocidas', marca: 'Genérico', unidadMedida: GRAMO, kcalCada100g: 116, esVegetariano: true, esVegano: true, nutrientes: { Proteínas: 9, Carbohidratos: 20.1, Fibra: 7.9, Hierro: 3.3 } },
  { nombre: 'Yogur natural', marca: 'Ser', unidadMedida: GRAMO, kcalCada100g: 61, esVegetariano: true, esVegano: false, nutrientes: { Proteínas: 3.5, Carbohidratos: 4.7, Grasas: 3.3, Calcio: 121 } },
  { nombre: 'Manzana', marca: 'Genérico', unidadMedida: UNIDAD, kcalCada100g: 95, esVegetariano: true, esVegano: true, nutrientes: { Carbohidratos: 25, Fibra: 4.4, 'Vitamina C': 8.4 } },
  { nombre: 'Aceite de oliva', marca: 'Cocinero', unidadMedida: MILILITRO, kcalCada100g: 820, esVegetariano: true, esVegano: true, nutrientes: { Grasas: 91 } },
  { nombre: 'Pan integral', marca: 'Fargo', unidadMedida: GRAMO, kcalCada100g: 247, esVegetariano: true, esVegano: true, nutrientes: { Proteínas: 13, Carbohidratos: 41, Grasas: 3.4, Fibra: 7 } },
  { nombre: 'Queso blanco descremado', marca: 'Genérico', unidadMedida: GRAMO, kcalCada100g: 70, esVegetariano: true, esVegano: false, nutrientes: { Proteínas: 11, Carbohidratos: 4, Grasas: 1, Calcio: 120 } },
  { nombre: 'Atún al natural', marca: 'Genérico', unidadMedida: GRAMO, kcalCada100g: 116, esVegetariano: false, esVegano: false, nutrientes: { Proteínas: 26, Grasas: 1 } },
  { nombre: 'Carne vacuna magra', marca: 'Genérico', unidadMedida: GRAMO, kcalCada100g: 150, esVegetariano: false, esVegano: false, nutrientes: { Proteínas: 22, Grasas: 7, Hierro: 2.5 } },
  { nombre: 'Merluza', marca: 'Genérico', unidadMedida: GRAMO, kcalCada100g: 90, esVegetariano: false, esVegano: false, nutrientes: { Proteínas: 18, Grasas: 1.5 } },
  { nombre: 'Batata', marca: 'Genérico', unidadMedida: GRAMO, kcalCada100g: 86, esVegetariano: true, esVegano: true, nutrientes: { Proteínas: 1.6, Carbohidratos: 20, Fibra: 3, Potasio: 337, 'Vitamina C': 2.4 } },
  { nombre: 'Papa hervida', marca: 'Genérico', unidadMedida: GRAMO, kcalCada100g: 87, esVegetariano: true, esVegano: true, nutrientes: { Proteínas: 1.9, Carbohidratos: 20, Potasio: 379 } },
  { nombre: 'Fideos cocidos', marca: 'Matarazzo', unidadMedida: GRAMO, kcalCada100g: 158, esVegetariano: true, esVegano: true, nutrientes: { Proteínas: 5.8, Carbohidratos: 31, Grasas: 0.9 } },
  { nombre: 'Brócoli', marca: 'Genérico', unidadMedida: GRAMO, kcalCada100g: 34, esVegetariano: true, esVegano: true, nutrientes: { Proteínas: 2.8, Carbohidratos: 7, Fibra: 2.6, Calcio: 47, 'Vitamina C': 89 } },
  { nombre: 'Lechuga', marca: 'Genérico', unidadMedida: GRAMO, kcalCada100g: 15, esVegetariano: true, esVegano: true, nutrientes: { Carbohidratos: 2.9, Fibra: 1.3 } },
  { nombre: 'Tomate', marca: 'Genérico', unidadMedida: GRAMO, kcalCada100g: 18, esVegetariano: true, esVegano: true, nutrientes: { Carbohidratos: 3.9, Potasio: 237, 'Vitamina C': 14 } },
  { nombre: 'Mantequilla de maní', marca: 'Genérico', unidadMedida: GRAMO, kcalCada100g: 588, esVegetariano: true, esVegano: true, nutrientes: { Proteínas: 25, Carbohidratos: 20, Grasas: 50, Fibra: 6 } },
  { nombre: 'Almendras', marca: 'Genérico', unidadMedida: GRAMO, kcalCada100g: 579, esVegetariano: true, esVegano: true, nutrientes: { Proteínas: 21, Carbohidratos: 22, Grasas: 50, Fibra: 12.5, Calcio: 269 } },
];

// ---------- Usuarios demo ----------

interface ComidaDemo {
  descripcion: string;
  /** Nombre del alimento y cantidad, en su unidad (g, ml o unidades). */
  alimentos: [string, number][];
}

/** Una comida de la dieta: nombre de la comida y horario HH:MM. */
type ComidaDelDia = [string, string];

interface UsuarioDemo {
  email: string;
  contraseña: string;
  nombres: string;
  apellido: string;
  sexo: Sexo;
  nivelActividad: NivelActividad;
  peso: number;
  altura: number;
  fechaNacimiento: string;
  dieta: { objetivoDieta: string; pesoObjetivo: number };
  comidas: Record<string, ComidaDemo>;
  semana: Record<DiaSemana, ComidaDelDia[]>;
}

const { LUNES, MARTES, MIERCOLES, JUEVES, VIERNES, SABADO, DOMINGO } = DiaSemana;

// Volumen: las mismas cuatro comidas todos los días, más snacks que cambian según el día.
const BASE_VOLUMEN: ComidaDelDia[] = [
  ['Avena con banana y maní', '08:00'],
  ['Pollo con arroz', '13:00'],
  ['Tostadas con queso y huevo', '17:00'],
  ['Fideos con carne', '21:00'],
];

const VOLUMEN: UsuarioDemo = {
  email: 'volumen@bizzfitness.local',
  contraseña: 'Volumen123',
  nombres: 'Demo',
  apellido: 'Volumen',
  sexo: Sexo.MASCULINO,
  nivelActividad: NivelActividad.ALTO,
  peso: 70,
  altura: 178,
  fechaNacimiento: '1999-08-20',
  dieta: { objetivoDieta: 'Volumen', pesoObjetivo: 76 },
  comidas: {
    'Avena con banana y maní': { descripcion: 'Desayuno', alimentos: [['Avena arrollada', 80], ['Leche descremada', 300], ['Banana', 120], ['Mantequilla de maní', 20]] },
    'Pollo con arroz': { descripcion: 'Almuerzo', alimentos: [['Pechuga de pollo', 200], ['Arroz blanco cocido', 300], ['Aceite de oliva', 10]] },
    'Tostadas con queso y huevo': { descripcion: 'Merienda', alimentos: [['Pan integral', 80], ['Queso blanco descremado', 60], ['Huevo', 2]] },
    'Fideos con carne': { descripcion: 'Cena', alimentos: [['Fideos cocidos', 300], ['Carne vacuna magra', 180], ['Tomate', 100], ['Aceite de oliva', 10]] },
    'Snack: banana': { descripcion: 'Snack', alimentos: [['Banana', 120]] },
    'Snack: huevos duros': { descripcion: 'Snack', alimentos: [['Huevo', 2]] },
    'Snack: almendras': { descripcion: 'Snack', alimentos: [['Almendras', 30]] },
  },
  semana: {
    [LUNES]: [...BASE_VOLUMEN, ['Snack: banana', '11:00']],
    [MARTES]: [...BASE_VOLUMEN, ['Snack: huevos duros', '11:00']],
    [MIERCOLES]: [...BASE_VOLUMEN, ['Snack: banana', '11:00'], ['Snack: almendras', '23:00']],
    [JUEVES]: [...BASE_VOLUMEN, ['Snack: huevos duros', '11:00']],
    [VIERNES]: [...BASE_VOLUMEN, ['Snack: banana', '11:00']],
    [SABADO]: [...BASE_VOLUMEN, ['Snack: almendras', '11:00']],
    [DOMINGO]: [...BASE_VOLUMEN, ['Snack: huevos duros', '11:00'], ['Snack: banana', '23:00']],
  },
};

// Definición: un menú distinto cada día. Almuerzo y cena cambian todos los días;
// desayuno y merienda rotan entre tres opciones, así que ningún día repite el menú de otro.
const DEFINICION: UsuarioDemo = {
  email: 'definicion@bizzfitness.local',
  contraseña: 'Definicion123',
  nombres: 'Demo',
  apellido: 'Definición',
  sexo: Sexo.FEMENINO,
  nivelActividad: NivelActividad.MEDIO,
  peso: 64,
  altura: 168,
  fechaNacimiento: '1997-03-12',
  dieta: { objetivoDieta: 'Definición', pesoObjetivo: 59 },
  comidas: {
    'Yogur con manzana y avena': { descripcion: 'Desayuno', alimentos: [['Yogur natural', 200], ['Manzana', 1], ['Avena arrollada', 40]] },
    'Tostadas con queso blanco': { descripcion: 'Desayuno', alimentos: [['Pan integral', 80], ['Queso blanco descremado', 80]] },
    'Huevos revueltos con tostada': { descripcion: 'Desayuno', alimentos: [['Huevo', 3], ['Tomate', 80], ['Pan integral', 50]] },
    'Manzana con almendras': { descripcion: 'Merienda', alimentos: [['Manzana', 1], ['Almendras', 15]] },
    'Yogur con avena': { descripcion: 'Merienda', alimentos: [['Yogur natural', 200], ['Avena arrollada', 30]] },
    'Puñado de almendras': { descripcion: 'Merienda', alimentos: [['Almendras', 30]] },
    'Pollo con brócoli y arroz': { descripcion: 'Almuerzo', alimentos: [['Pechuga de pollo', 150], ['Brócoli', 200], ['Arroz blanco cocido', 150], ['Aceite de oliva', 5]] },
    'Merluza con batata': { descripcion: 'Almuerzo', alimentos: [['Merluza', 200], ['Batata', 250], ['Aceite de oliva', 5]] },
    'Ensalada de atún y papa': { descripcion: 'Almuerzo', alimentos: [['Atún al natural', 120], ['Papa hervida', 150], ['Lechuga', 80], ['Tomate', 100], ['Aceite de oliva', 5]] },
    'Lentejas con arroz': { descripcion: 'Almuerzo', alimentos: [['Lentejas cocidas', 250], ['Arroz blanco cocido', 150]] },
    'Carne con ensalada y papa': { descripcion: 'Almuerzo', alimentos: [['Carne vacuna magra', 150], ['Papa hervida', 200], ['Lechuga', 80], ['Tomate', 100], ['Aceite de oliva', 5]] },
    'Pollo con papa': { descripcion: 'Almuerzo', alimentos: [['Pechuga de pollo', 150], ['Papa hervida', 250], ['Aceite de oliva', 5]] },
    'Atún con arroz': { descripcion: 'Almuerzo', alimentos: [['Atún al natural', 150], ['Arroz blanco cocido', 200], ['Aceite de oliva', 5]] },
    'Merluza con brócoli y papa': { descripcion: 'Cena', alimentos: [['Merluza', 180], ['Brócoli', 200], ['Papa hervida', 150], ['Aceite de oliva', 5]] },
    'Huevos con ensalada': { descripcion: 'Cena', alimentos: [['Huevo', 3], ['Lechuga', 80], ['Tomate', 100], ['Pan integral', 60], ['Aceite de oliva', 5]] },
    'Pollo con ensalada y batata': { descripcion: 'Cena', alimentos: [['Pechuga de pollo', 150], ['Batata', 200], ['Lechuga', 80], ['Tomate', 100], ['Aceite de oliva', 5]] },
    'Carne con brócoli y arroz': { descripcion: 'Cena', alimentos: [['Carne vacuna magra', 150], ['Brócoli', 200], ['Arroz blanco cocido', 150]] },
    'Lentejas con tomate': { descripcion: 'Cena', alimentos: [['Lentejas cocidas', 250], ['Tomate', 150], ['Arroz blanco cocido', 100]] },
    'Merluza con papa': { descripcion: 'Cena', alimentos: [['Merluza', 200], ['Papa hervida', 250], ['Aceite de oliva', 5]] },
    'Atún con batata': { descripcion: 'Cena', alimentos: [['Atún al natural', 150], ['Batata', 250], ['Aceite de oliva', 5]] },
  },
  semana: {
    [LUNES]: [['Yogur con manzana y avena', '08:00'], ['Pollo con brócoli y arroz', '13:00'], ['Manzana con almendras', '17:00'], ['Merluza con brócoli y papa', '21:00']],
    [MARTES]: [['Tostadas con queso blanco', '08:00'], ['Merluza con batata', '13:00'], ['Yogur con avena', '17:00'], ['Huevos con ensalada', '21:00']],
    [MIERCOLES]: [['Huevos revueltos con tostada', '08:00'], ['Ensalada de atún y papa', '13:00'], ['Puñado de almendras', '17:00'], ['Pollo con ensalada y batata', '21:00']],
    [JUEVES]: [['Yogur con manzana y avena', '08:00'], ['Lentejas con arroz', '13:00'], ['Yogur con avena', '17:00'], ['Carne con brócoli y arroz', '21:00']],
    [VIERNES]: [['Tostadas con queso blanco', '08:00'], ['Carne con ensalada y papa', '13:00'], ['Puñado de almendras', '17:00'], ['Lentejas con tomate', '21:00']],
    [SABADO]: [['Huevos revueltos con tostada', '08:00'], ['Pollo con papa', '13:00'], ['Manzana con almendras', '17:00'], ['Merluza con papa', '21:00']],
    [DOMINGO]: [['Yogur con manzana y avena', '08:00'], ['Atún con arroz', '13:00'], ['Puñado de almendras', '17:00'], ['Atún con batata', '21:00']],
  },
};

const USUARIOS_DEMO = [VOLUMEN, DEFINICION];

// ---------- Carga ----------

/** Crea el usuario demo con sus comidas y su dieta (seleccionada). Si ya existía, no hace nada. */
async function cargarUsuario(em: EntityManager, demo: UsuarioDemo, alimentos: Map<string, Alimento>): Promise<void> {
  if (await em.count(Usuario, { email: demo.email })) {
    console.log(`${demo.email} ya existía: no se cambió.`);
    return;
  }
  const { comidas: comidasDemo, semana, dieta: datosDieta, ...datosUsuario } = demo;
  const usuario = await crearUsuario({ ...datosUsuario, rol: Rol.USUARIO });

  const comidas = new Map<string, Comida>();
  for (const [nombre, { descripcion, alimentos: items }] of Object.entries(comidasDemo)) {
    const comida = em.create(Comida, { nombre, descripcion, usuario });
    for (const [alimento, cantidadUnidad] of items) {
      em.create(AlimentoComida, { comida, alimento: alimentos.get(alimento)!, cantidadUnidad });
    }
    comidas.set(nombre, comida);
  }

  const dieta = em.create(Dieta, { ...datosDieta, seleccionada: true, usuario });
  for (const [diaSemana, delDia] of Object.entries(semana) as [DiaSemana, ComidaDelDia[]][]) {
    for (const [comida, horario] of delDia) {
      em.create(ComidaDieta, { dieta, comida: comidas.get(comida)!, diaSemana, horario });
    }
  }
  await em.flush();
  console.log(`Cargado: ${demo.email} / ${demo.contraseña} (dieta ${datosDieta.objetivoDieta})`);
}

await iniciarOrm();
try {
  await conContexto(async () => {
    const em = orm().em;

    const nutrientes = new Map<string, Nutriente>();
    for (const n of NUTRIENTES) {
      nutrientes.set(n.nombre, (await em.findOne(Nutriente, { nombre: n.nombre })) ?? em.create(Nutriente, n));
    }

    const alimentos = new Map<string, Alimento>();
    for (const { nutrientes: valores, ...datos } of ALIMENTOS) {
      let alimento = await em.findOne(Alimento, { nombre: datos.nombre, marca: datos.marca });
      if (!alimento) {
        alimento = em.create(Alimento, datos);
        for (const [nutriente, cantidadCada100g] of Object.entries(valores)) {
          em.create(AlimentoNutriente, { alimento, nutriente: nutrientes.get(nutriente)!, cantidadCada100g });
        }
      }
      alimentos.set(datos.nombre, alimento);
    }
    await em.flush();

    for (const demo of USUARIOS_DEMO) await cargarUsuario(em, demo, alimentos);
  });
} finally {
  await cerrarOrm();
}
