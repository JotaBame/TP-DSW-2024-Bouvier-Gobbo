// Textos y formatos que se muestran en pantalla.
import type { DiaSemana, NivelActividad, Sexo, TipoNutriente, UnidadAlimento } from '../models';

export const DIAS: DiaSemana[] = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];

export const NOMBRE_DIA: Record<DiaSemana, string> = {
  lunes: 'Lunes',
  martes: 'Martes',
  miercoles: 'Miércoles',
  jueves: 'Jueves',
  viernes: 'Viernes',
  sabado: 'Sábado',
  domingo: 'Domingo',
};

export const NOMBRE_ACTIVIDAD: Record<NivelActividad, string> = {
  bajo: 'Bajo',
  medio: 'Medio',
  alto: 'Alto',
};

export const NOMBRE_SEXO: Record<Sexo, string> = { masculino: 'Masculino', femenino: 'Femenino' };

export const NOMBRE_TIPO: Record<TipoNutriente, string> = { macro: 'Macronutriente', micro: 'Micronutriente' };

export const NOMBRE_UNIDAD: Record<UnidadAlimento, string> = { g: 'gramos', ml: 'mililitros', unidad: 'unidades' };

/** "cada 100 g", "cada 100 ml" o "por unidad". */
export function textoBase(unidad: UnidadAlimento): string {
  return unidad === 'unidad' ? 'por unidad' : `cada 100 ${unidad}`;
}

/** Abreviatura para mostrar junto a una cantidad: "50 g", "2 u." */
export function abreviaturaUnidad(unidad: UnidadAlimento): string {
  return unidad === 'unidad' ? 'u.' : unidad;
}

const numero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });
export const formatearNumero = (n: number) => numero.format(n);
export const formatearKcal = (n: number) => `${numero.format(Math.round(n))} kcal`;

/** Fecha local de hoy como AAAA-MM-DD. */
export function hoyLocal(fecha = new Date()): string {
  const a = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${a}-${m}-${d}`;
}

/** "1999-03-10" (como la guarda la API) -> "10/03/1999" (como la ve el usuario). */
export function isoAFechaVisible(iso: string): string {
  const [a, m, d] = iso.split('-');
  return a && m && d ? `${d}/${m}/${a}` : '';
}

/**
 * "10/03/1999" (como la escribe el usuario) -> "1999-03-10" (como la espera la API).
 * Si no es una fecha real (por ejemplo 31/02/2000), devuelve null.
 */
export function fechaVisibleAIso(texto: string): string | null {
  const partes = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto.trim());
  if (!partes) return null;
  const [d, m, a] = partes.slice(1).map(Number);
  const fecha = new Date(a, m - 1, d);
  if (fecha.getFullYear() !== a || fecha.getMonth() !== m - 1 || fecha.getDate() !== d) return null;
  return `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** "23 de diciembre de 2026" a partir de AAAA-MM-DD. */
export function formatearFecha(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function diaDeHoy(fecha = new Date()): DiaSemana {
  const indice = (fecha.getDay() + 6) % 7; // getDay: domingo = 0; acá lunes = 0
  return DIAS[indice];
}

/** Texto de cuánto lleva con la dieta: "Empezaste hoy", "Llevás 5 días", "Llevás 2 semanas y 3 días". */
export function textoTiempoConDieta(dias: number): string {
  if (dias <= 0) return 'Empezaste hoy';
  const semanas = Math.floor(dias / 7);
  const resto = dias % 7;
  const textoDias = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`;
  if (semanas === 0) return `Llevás ${textoDias(dias)}`;
  const textoSemanas = `${semanas} ${semanas === 1 ? 'semana' : 'semanas'}`;
  return resto === 0 ? `Llevás ${textoSemanas}` : `Llevás ${textoSemanas} y ${textoDias(resto)}`;
}
