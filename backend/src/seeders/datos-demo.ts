// Datos de ejemplo que cargan los seeders: nutrientes, tipos de alimento con sus variedades y dos usuarios demo,
// cada uno con sus comidas y una dieta:
//   - Volumen: las mismas cuatro comidas todos los días, más snacks que cambian según el día.
//   - Definición: un menú distinto cada día de la semana.
// Los valores nutricionales son aproximados (solo para demo).
import { TipoNutriente } from '../modules/nutriente/nutriente.entity.js';
import { UnidadAlimento } from '../modules/tipo-alimento/tipo-alimento.entity.js';
import { NivelActividad, Sexo } from '../modules/usuario/usuario.entity.js';
import { DiaSemana } from '../modules/dieta/comida-dieta.entity.js';

// ---------- Nutrientes ----------

export interface NutrienteDemo {
  nombre: string;
  unidadMedida: string;
  tipo: TipoNutriente;
}

export const NUTRIENTES: NutrienteDemo[] = [
  { nombre: 'Proteínas', unidadMedida: 'g', tipo: TipoNutriente.MACRO },
  { nombre: 'Carbohidratos', unidadMedida: 'g', tipo: TipoNutriente.MACRO },
  { nombre: 'Grasas', unidadMedida: 'g', tipo: TipoNutriente.MACRO },
  { nombre: 'Fibra', unidadMedida: 'g', tipo: TipoNutriente.MACRO },
  { nombre: 'Calcio', unidadMedida: 'mg', tipo: TipoNutriente.MICRO },
  { nombre: 'Hierro', unidadMedida: 'mg', tipo: TipoNutriente.MICRO },
  { nombre: 'Vitamina C', unidadMedida: 'mg', tipo: TipoNutriente.MICRO },
  { nombre: 'Potasio', unidadMedida: 'mg', tipo: TipoNutriente.MICRO },
];

// ---------- Tipos de alimento y sus variedades (Alimento) ----------

export interface VariedadDemo {
  variedad: string;
  /** Cada 100 g (o 100 ml). */
  kcalPor100g: number;
  /** Nombre del nutriente y su cantidad cada 100 g (o 100 ml). */
  nutrientes: Record<string, number>;
}

export interface TipoAlimentoDemo {
  nombre: string;
  unidadMedida: UnidadAlimento;
  /** Si no viene, 100. En los que van por unidad: lo que pesa una unidad en gramos. */
  porcionReferencia?: number;
  esVegetariano: boolean;
  esVegano: boolean;
  /** La primera es la que usan las comidas demo. */
  variedades: VariedadDemo[];
}

const { GRAMO, MILILITRO, UNIDAD } = UnidadAlimento;

export const TIPOS_ALIMENTO: TipoAlimentoDemo[] = [
  { nombre: 'Avena arrollada', unidadMedida: GRAMO, porcionReferencia: 30, esVegetariano: true, esVegano: true, variedades: [{ variedad: 'Quaker', kcalPor100g: 389, nutrientes: { Proteínas: 16.9, Carbohidratos: 66.3, Grasas: 6.9, Fibra: 10.6, Hierro: 4.7 } }] },
  { nombre: 'Leche descremada', unidadMedida: MILILITRO, porcionReferencia: 200, esVegetariano: true, esVegano: false, variedades: [{ variedad: 'La Serenísima', kcalPor100g: 35, nutrientes: { Proteínas: 3.4, Carbohidratos: 5, Grasas: 0.1, Calcio: 125 } }] },
  // Por unidad: un huevo pesa en promedio unos 50 g.
  { nombre: 'Huevo', unidadMedida: UNIDAD, porcionReferencia: 50, esVegetariano: true, esVegano: false, variedades: [{ variedad: 'De gallina', kcalPor100g: 144, nutrientes: { Proteínas: 12.6, Grasas: 9.6, Hierro: 1.8 } }] },
  {
    nombre: 'Banana', unidadMedida: GRAMO, porcionReferencia: 130, esVegetariano: true, esVegano: true,
    variedades: [
      { variedad: 'Ecuatoriana', kcalPor100g: 89, nutrientes: { Proteínas: 1.1, Carbohidratos: 22.8, Fibra: 2.6, Potasio: 358, 'Vitamina C': 8.7 } },
      { variedad: 'Boliviana', kcalPor100g: 92, nutrientes: { Proteínas: 1.1, Carbohidratos: 23.5, Fibra: 2.4, Potasio: 350, 'Vitamina C': 8.5 } },
    ],
  },
  { nombre: 'Pechuga de pollo', unidadMedida: GRAMO, porcionReferencia: 114, esVegetariano: false, esVegano: false, variedades: [{ variedad: 'Sin piel', kcalPor100g: 165, nutrientes: { Proteínas: 31, Grasas: 3.6 } }] },
  { nombre: 'Arroz blanco cocido', unidadMedida: GRAMO, porcionReferencia: 140, esVegetariano: true, esVegano: true, variedades: [{ variedad: 'Gallo', kcalPor100g: 130, nutrientes: { Proteínas: 2.7, Carbohidratos: 28.2, Grasas: 0.3 } }] },
  { nombre: 'Lentejas cocidas', unidadMedida: GRAMO, porcionReferencia: 90, esVegetariano: true, esVegano: true, variedades: [{ variedad: 'Común', kcalPor100g: 116, nutrientes: { Proteínas: 9, Carbohidratos: 20.1, Fibra: 7.9, Hierro: 3.3 } }] },
  { nombre: 'Yogur natural', unidadMedida: GRAMO, porcionReferencia: 200, esVegetariano: true, esVegano: false, variedades: [{ variedad: 'Ser', kcalPor100g: 61, nutrientes: { Proteínas: 3.5, Carbohidratos: 4.7, Grasas: 3.3, Calcio: 121 } }] },
  // Por unidad: una manzana mediana pesa en promedio unos 180 g.
  { nombre: 'Manzana', unidadMedida: UNIDAD, porcionReferencia: 200, esVegetariano: true, esVegano: true, variedades: [{ variedad: 'Roja', kcalPor100g: 53, nutrientes: { Carbohidratos: 13.9, Fibra: 2.4, 'Vitamina C': 4.7 } }] },
  {
    nombre: 'Aceite de oliva', unidadMedida: MILILITRO, porcionReferencia: 13, esVegetariano: true, esVegano: true,
    variedades: [
      { variedad: 'Cocinero', kcalPor100g: 820, nutrientes: { Grasas: 91 } },
      { variedad: 'Nucete', kcalPor100g: 820, nutrientes: { Grasas: 91 } },
    ],
  },
  { nombre: 'Pan integral', unidadMedida: GRAMO, porcionReferencia: 50, esVegetariano: true, esVegano: true, variedades: [{ variedad: 'Fargo', kcalPor100g: 247, nutrientes: { Proteínas: 13, Carbohidratos: 41, Grasas: 3.4, Fibra: 7 } }] },
  { nombre: 'Queso blanco descremado', unidadMedida: GRAMO, porcionReferencia: 30, esVegetariano: true, esVegano: false, variedades: [{ variedad: 'Común', kcalPor100g: 70, nutrientes: { Proteínas: 11, Carbohidratos: 4, Grasas: 1, Calcio: 120 } }] },
  { nombre: 'Atún al natural', unidadMedida: GRAMO, porcionReferencia: 60, esVegetariano: false, esVegano: false, variedades: [{ variedad: 'En lata', kcalPor100g: 116, nutrientes: { Proteínas: 26, Grasas: 1 } }] },
  { nombre: 'Carne vacuna magra', unidadMedida: GRAMO, porcionReferencia: 114, esVegetariano: false, esVegano: false, variedades: [{ variedad: 'Nalga', kcalPor100g: 150, nutrientes: { Proteínas: 22, Grasas: 7, Hierro: 2.5 } }] },
  { nombre: 'Merluza', unidadMedida: GRAMO, porcionReferencia: 110, esVegetariano: false, esVegano: false, variedades: [{ variedad: 'Filet', kcalPor100g: 90, nutrientes: { Proteínas: 18, Grasas: 1.5 } }] },
  { nombre: 'Batata', unidadMedida: GRAMO, porcionReferencia: 180, esVegetariano: true, esVegano: true, variedades: [{ variedad: 'Común', kcalPor100g: 86, nutrientes: { Proteínas: 1.6, Carbohidratos: 20, Fibra: 3, Potasio: 337, 'Vitamina C': 2.4 } }] },
  { nombre: 'Papa hervida', unidadMedida: GRAMO, porcionReferencia: 200, esVegetariano: true, esVegano: true, variedades: [{ variedad: 'Común', kcalPor100g: 87, nutrientes: { Proteínas: 1.9, Carbohidratos: 20, Potasio: 379 } }] },
  { nombre: 'Fideos cocidos', unidadMedida: GRAMO, porcionReferencia: 140, esVegetariano: true, esVegano: true, variedades: [{ variedad: 'Matarazzo', kcalPor100g: 158, nutrientes: { Proteínas: 5.8, Carbohidratos: 31, Grasas: 0.9 } }] },
  { nombre: 'Brócoli', unidadMedida: GRAMO, porcionReferencia: 85, esVegetariano: true, esVegano: true, variedades: [{ variedad: 'Común', kcalPor100g: 34, nutrientes: { Proteínas: 2.8, Carbohidratos: 7, Fibra: 2.6, Calcio: 47, 'Vitamina C': 89 } }] },
  { nombre: 'Lechuga', unidadMedida: GRAMO, porcionReferencia: 85, esVegetariano: true, esVegano: true, variedades: [{ variedad: 'Criolla', kcalPor100g: 15, nutrientes: { Carbohidratos: 2.9, Fibra: 1.3 } }] },
  { nombre: 'Tomate', unidadMedida: GRAMO, porcionReferencia: 150, esVegetariano: true, esVegano: true, variedades: [{ variedad: 'Redondo', kcalPor100g: 18, nutrientes: { Carbohidratos: 3.9, Potasio: 237, 'Vitamina C': 14 } }] },
  { nombre: 'Mantequilla de maní', unidadMedida: GRAMO, porcionReferencia: 20, esVegetariano: true, esVegano: true, variedades: [{ variedad: 'Común', kcalPor100g: 588, nutrientes: { Proteínas: 25, Carbohidratos: 20, Grasas: 50, Fibra: 6 } }] },
  { nombre: 'Almendras', unidadMedida: GRAMO, porcionReferencia: 15, esVegetariano: true, esVegano: true, variedades: [{ variedad: 'Peladas', kcalPor100g: 579, nutrientes: { Proteínas: 21, Carbohidratos: 22, Grasas: 50, Fibra: 12.5, Calcio: 269 } }] },
];

// ---------- Usuarios demo ----------

export interface ComidaDemo {
  descripcion: string;
  /** Nombre del tipo de alimento (se usa su primera variedad) y cantidad, en su unidad (g, ml o unidades). */
  alimentos: [string, number][];
}

/** Una comida de la dieta: nombre de la comida y horario HH:MM. */
export type ComidaDelDia = [string, string];

export interface UsuarioDemo {
  email: string;
  contraseña: string;
  nombres: string;
  apellido: string;
  sexo: Sexo;
  nivelActividad: NivelActividad;
  /** Primer peso del historial. */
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

export const USUARIOS_DEMO = [VOLUMEN, DEFINICION];
