// Tipos de los datos que devuelve y recibe la API.
// Tienen que coincidir con lo que arman los archivos *.presentar.ts del backend (ver docs/api.md).

export type Sexo = 'masculino' | 'femenino';
export type NivelActividad = 'bajo' | 'medio' | 'alto';
export type TipoNutriente = 'macro' | 'micro';
export type UnidadAlimento = 'g' | 'ml' | 'unidad';
export type DiaSemana = 'lunes' | 'martes' | 'miercoles' | 'jueves' | 'viernes' | 'sabado' | 'domingo';
/** Estado de una comida en el seguimiento diario. */
export type EstadoSeguimiento = 'pendiente' | 'cumplido' | 'omitido';

// ─── Usuarios ────────────────────────────────────────────────────────────────

export interface Usuario {
  id: number;
  nombres: string;
  apellido: string;
  email: string;
  sexo: Sexo;
  nivelActividad: NivelActividad;
  esAdmin: boolean;
  /** El último peso del historial. */
  peso: number | null;
  altura: number;
  fechaNacimiento: string;
  fechaRegistro: string;
}

export interface DatosPersonales {
  nombres: string;
  apellido: string;
  sexo: Sexo;
  nivelActividad: NivelActividad;
  /** Mandarlo agrega una entrada al historial de peso con la fecha de hoy. */
  peso: number;
  altura: number;
  fechaNacimiento: string;
}

/** Una entrada de historialPesoUsuario. */
export interface PesoRegistrado {
  id: number;
  fecha: string;
  peso: number;
}

export interface Sesion {
  token: string;
  usuario: Usuario;
}

// ─── Nutrientes ──────────────────────────────────────────────────────────────

export interface Nutriente {
  id: number;
  nombre: string;
  unidadMedida: string;
  tipo: TipoNutriente;
}

// ─── Tipos de alimento y sus variedades (alimentos) ──────────────────────────

/** El alimento en general (por ejemplo, "Banana"). Sus variedades o marcas son los alimentos. */
export interface TipoAlimentoResumen {
  id: number;
  nombre: string;
  unidadMedida: UnidadAlimento;
  /** En g o ml. En los que se miden por unidad, lo que pesa en promedio una unidad. */
  porcionReferencia: number;
  esVegetariano: boolean;
  esVegano: boolean;
  /** Solo le llega al admin. A los demás no les llegan los dados de baja. */
  activo?: boolean;
}

export interface VariedadDeTipo {
  id: number;
  variedad: string;
  kcalPor100g: number;
  /** Solo le llega al admin. A los demás no les llegan las variedades dadas de baja. */
  activo?: boolean;
}

export interface TipoAlimento extends TipoAlimentoResumen {
  alimentos: VariedadDeTipo[];
}

export interface DatosTipoAlimento {
  nombre: string;
  unidadMedida: UnidadAlimento;
  porcionReferencia: number;
  esVegetariano: boolean;
  esVegano: boolean;
}

/** Una variedad de un tipo de alimento, como la devuelve el listado. */
export interface AlimentoResumen {
  id: number;
  tipoAlimentoId: number;
  /** Nombre del tipo de alimento. */
  nombre: string;
  variedad: string;
  unidadMedida: UnidadAlimento;
  porcionReferencia: number;
  kcalPor100g: number;
  /** /kcalPorPorcion: las calorías de una porción de referencia (o de una unidad). */
  kcalPorPorcion: number;
  esVegetariano: boolean;
  esVegano: boolean;
  /** Solo le llega al admin: false si lo dio de baja (a él o a su tipo). */
  activo?: boolean;
}

export interface NutrienteDeAlimento extends Nutriente {
  cantidadPor100g: number;
  /** /cantidadPorPorcion */
  cantidadPorPorcion: number;
}

export interface Alimento extends AlimentoResumen {
  nutrientes: NutrienteDeAlimento[];
}

export interface DatosAlimento {
  tipoAlimentoId: number;
  variedad: string;
  kcalPor100g: number;
  nutrientes: { nutrienteId: number; cantidadPor100g: number }[];
}

// ─── Comidas ─────────────────────────────────────────────────────────────────

export interface ComidaResumen {
  id: number;
  nombre: string;
  descripcion: string;
  codigoCompartir: string;
  cantidadAlimentos: number;
  calorias: number;
  tieneAlimentosDadosDeBaja: boolean;
  /** El admin cambió el valor nutricional de algún alimento desde la última vez que la abrió. */
  tieneAlimentosModificados: boolean;
}

/** Cuánto aporta un alimento a la comida. */
export interface AlimentoDeComida {
  alimentoId: number;
  tipoAlimentoId: number;
  nombre: string;
  variedad: string;
  unidadMedida: UnidadAlimento;
  /** En g, ml o unidades, según el tipo de alimento. */
  cantidadAlimento: number;
  calorias: number;
  nutrientes: { id: number; nombre: string; unidadMedida: string; cantidad: number }[];
  /** false si el admin lo dio de baja: se le sugiere al usuario cambiarlo. */
  activo: boolean;
  /** El admin cambió su valor nutricional desde la última vez que se abrió la comida. */
  alimentoModificado: boolean;
  esVegano: boolean;
  esVegetariano: boolean;
}

export interface NutrienteSumado extends Nutriente {
  cantidad: number;
}

export interface Comida extends ComidaResumen {
  esVegana: boolean;
  esVegetariana: boolean;
  alimentos: AlimentoDeComida[];
  nutrientes: NutrienteSumado[];
}

export interface DatosComida {
  nombre: string;
  descripcion: string;
  alimentos: { alimentoId: number; cantidadAlimento: number }[];
}

// ─── Dietas ──────────────────────────────────────────────────────────────────

export interface DietaResumen {
  id: number;
  fechaCreacion: string;
  pesoObjetivo: number;
  objetivoDieta: string;
  /** Cuántos días piensa seguirla, desde fechaCreacion. null: sin fin. */
  duracionEnDias: number | null;
  codigoCompartir: string;
  /** La que sigue el usuario (como mucho una). */
  seguida: boolean;
  cantidadComidas: number;
}

export interface ComidaEnDieta {
  /** Id de la ComidaDieta. */
  id: number;
  comidaId: number;
  nombre: string;
  horario: string;
  calorias: number;
  tieneAlimentosDadosDeBaja: boolean;
}

export interface DiaDeDieta {
  diaSemana: DiaSemana;
  comidas: ComidaEnDieta[];
  calorias: number;
  /** Calorías del día menos las kcalDiarias. */
  diferencia: number;
  porcentajeDiferencia: number;
  /** Se aleja más del margen (2%) de las kcalDiarias. */
  fueraDeMargen: boolean;
}

export interface Dieta extends DietaResumen {
  /** /kcalDiarias: lo que necesita el usuario por día para esta dieta. */
  kcalDiarias: number;
  semana: DiaDeDieta[];
  /** En palabras, los días que se alejan más del margen (2%). Avisar no impide guardarla. */
  avisos: string[];
}

/** "todos" repite la misma comida los 7 días (solo al agregarla). */
export type DiaOTodos = DiaSemana | 'todos';

export interface DatosDieta {
  pesoObjetivo: number;
  objetivoDieta: string;
  duracionEnDias: number | null;
  comidas: { id?: number; comidaId: number; diaSemana: DiaOTodos; horario: string }[];
}

// ─── Seguimiento diario ──────────────────────────────────────────────────────

export interface ComidaDelDia {
  seguimientoId: number;
  comidaDietaId: number;
  comidaId: number;
  nombre: string;
  horario: string;
  estado: EstadoSeguimiento;
  calorias: number;
  tieneAlimentosDadosDeBaja: boolean;
}

export interface ResumenDelDia {
  fecha: string;
  diaSemana: DiaSemana;
  comidas: ComidaDelDia[];
  /** Calorías de las comidas cumplidas. */
  caloriasConsumidas: number;
  /** Calorías de todas las comidas del día. */
  caloriasDelDia: number;
  nutrientesConsumidos: NutrienteSumado[];
  comidasConsumidas: number;
  comidasDelDia: number;
  porcentajeDeComidas: number;
  porcentajeDeCalorias: number;
  /** La dieta que sigue hoy (null si no sigue ninguna). */
  dieta: { id: number; objetivoDieta: string } | null;
  kcalDiarias: number | null;
  porcentajeDeKcalDiarias: number;
  /** Gramos por día de la dieta que sigue (1,6 g de proteína por kg, grasas 30 % de las kcal, el resto carbohidratos), o null. */
  macrosDiarios: { proteinas: number; carbohidratos: number; grasas: number } | null;
}

/** Aviso de alimentos que el admin cambió, en comidas del usuario que todavía no abrió. */
export interface AvisoAlimentosModificados {
  alimentosModificados: number;
  comidas: { id: number; nombre: string }[];
}
