// Tipos de los datos que devuelve y recibe la API.
// Tienen que coincidir con lo que arman los archivos *.presentar.ts del backend.

export type Rol = 'admin' | 'usuario';
export type Sexo = 'masculino' | 'femenino';
export type NivelActividad = 'bajo' | 'medio' | 'alto';
export type TipoNutriente = 'macro' | 'micro';
export type UnidadAlimento = 'g' | 'ml' | 'unidad';
export type DiaSemana = 'lunes' | 'martes' | 'miercoles' | 'jueves' | 'viernes' | 'sabado' | 'domingo';

export interface Usuario {
  id: number;
  nombres: string;
  apellido: string;
  email: string;
  rol: Rol;
  sexo: Sexo;
  nivelActividad: NivelActividad;
  peso: number;
  altura: number;
  fechaNacimiento: string;
  fechaRegistro: string;
  /** Derivado: suma de las calorías de las comidas de hoy en la dieta seleccionada. Solo viene en el perfil. */
  caloriasDiarias?: number;
}

export interface DatosPersonales {
  nombres: string;
  apellido: string;
  sexo: Sexo;
  nivelActividad: NivelActividad;
  peso: number;
  altura: number;
  fechaNacimiento: string;
}

export interface Sesion {
  token: string;
  usuario: Usuario;
}

export interface Nutriente {
  id: number;
  nombre: string;
  unidadMedida: string;
  tipo: TipoNutriente;
}

export interface AlimentoResumen {
  id: number;
  nombre: string;
  marca: string;
  unidadMedida: UnidadAlimento;
  /** 100 para g y ml, 1 para unidad: a cuánto se refieren kcalCada100g y cantidadCada100g. */
  cantidadBase: number;
  kcalCada100g: number;
  esVegetariano: boolean;
  esVegano: boolean;
  /** false si el admin lo dio de baja: las comidas que lo usan avisan que hay que reemplazarlo. */
  activo: boolean;
}

export interface NutrienteDeAlimento extends Nutriente {
  cantidadCada100g: number;
}

export interface Alimento extends AlimentoResumen {
  nutrientes: NutrienteDeAlimento[];
}

export interface DatosAlimento {
  nombre: string;
  marca: string;
  unidadMedida: UnidadAlimento;
  kcalCada100g: number;
  esVegetariano: boolean;
  esVegano: boolean;
  nutrientes: { nutrienteId: number; cantidadCada100g: number }[];
}

export interface ComidaResumen {
  id: number;
  nombre: string;
  descripcion: string;
  cantidadAlimentos: number;
  calorias: number;
  tieneAlimentosDadosDeBaja: boolean;
}

export interface AlimentoDeComida {
  alimentoId: number;
  nombre: string;
  marca: string;
  unidadMedida: UnidadAlimento;
  cantidadUnidad: number;
  /** /calorias de AlimentoComida. */
  calorias: number;
  activo: boolean;
  esVegano: boolean;
  esVegetariano: boolean;
}

export interface Comida extends ComidaResumen {
  esVegana: boolean;
  esVegetariana: boolean;
  alimentos: AlimentoDeComida[];
  nutrientes: (Nutriente & { cantidad: number })[];
}

export interface DatosComida {
  nombre: string;
  descripcion: string;
  alimentos: { alimentoId: number; cantidadUnidad: number }[];
}

export interface DietaResumen {
  id: number;
  fechaCreacion: string;
  pesoObjetivo: number;
  objetivoDieta: string;
  /** La dieta que sigue el usuario. Una sola por usuario. */
  seleccionada: boolean;
  cantidadComidas: number;
}

export interface ComidaEnDieta {
  id: number;
  comidaId: number;
  nombre: string;
  horario: string;
  calorias: number;
  consumida: boolean;
  tieneAlimentosDadosDeBaja: boolean;
}

export interface DiaDeDieta {
  diaSemana: DiaSemana;
  comidas: ComidaEnDieta[];
  calorias: number;
}

export interface Dieta extends DietaResumen {
  semana: DiaDeDieta[];
}

/** "todos" repite la misma comida los 7 días (solo al agregarla). */
export type DiaOTodos = DiaSemana | 'todos';

export interface DatosDieta {
  pesoObjetivo: number;
  objetivoDieta: string;
  comidas: { id?: number; comidaId: number; diaSemana: DiaOTodos; horario: string }[];
}

export interface ComidaDelDia {
  comidaDietaId: number;
  comidaId: number;
  nombre: string;
  horario: string;
  calorias: number;
  consumida: boolean;
  tieneAlimentosDadosDeBaja: boolean;
}

export interface ResumenDelDia {
  fecha: string;
  diaSemana: DiaSemana;
  dieta: { id: number; objetivoDieta: string } | null;
  comidas: ComidaDelDia[];
  caloriasConsumidas: number;
  /** /caloriasDiarias: suma de las calorías de las comidas del día. */
  caloriasDiarias: number;
  comidasConsumidas: number;
  comidasDelDia: number;
  porcentajeDeComidas: number;
  porcentajeDeCalorias: number;
}

/** La próxima comida de la dieta: de hoy o, si hoy no queda ninguna, del día siguiente que tenga. */
export interface ProximaComida extends ComidaDelDia {
  diaSemana: DiaSemana;
  fecha: string;
  esHoy: boolean;
}

/** Cuánto lleva con la dieta que sigue (se cuenta desde que se creó la dieta). */
export interface AvanceDeLaDieta {
  id: number;
  objetivoDieta: string;
  fechaCreacion: string;
  diasConLaDieta: number;
  /** Semanas completas. */
  semanasConLaDieta: number;
  comidasMarcadasEnLaSemana: number;
  comidasDeLaSemana: number;
}

/** Lo que muestra la pantalla de inicio, en un solo pedido (GET /api/inicio). */
export interface ResumenInicio {
  tieneDieta: boolean;
  dieta: AvanceDeLaDieta | null;
  hoy: ResumenDelDia;
  proximaComida: ProximaComida | null;
}
