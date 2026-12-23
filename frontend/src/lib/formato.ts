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

/** "23 de diciembre de 2026" a partir de AAAA-MM-DD. */
export function formatearFecha(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function diaDeHoy(fecha = new Date()): DiaSemana {
  const indice = (fecha.getDay() + 6) % 7; // getDay: domingo = 0; acá lunes = 0
  return DIAS[indice];
}
