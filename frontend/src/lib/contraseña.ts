// Las reglas de la contraseña, las mismas que controla el backend, para decir de una todo lo que falta.
import { enLista } from './texto';

export const CONTRASEÑA_MIN = 8;
export const CONTRASEÑA_MAX = 72;

/** Lo que va al lado de la etiqueta "Contraseña". */
export const REQUISITOS_CONTRASEÑA = `(${CONTRASEÑA_MIN} o más caracteres, una mayúscula, una minúscula y un número)`;

/** Todo lo que le falta a la contraseña, en una sola oración, o undefined si cumple con todo. */
export function problemaDeContraseña(contraseña: string): string | undefined {
  if (contraseña.length > CONTRASEÑA_MAX) return `Puede tener hasta ${CONTRASEÑA_MAX} caracteres.`;
  const faltan: string[] = [];
  if (contraseña.length < CONTRASEÑA_MIN) faltan.push(`${CONTRASEÑA_MIN - contraseña.length} ${CONTRASEÑA_MIN - contraseña.length === 1 ? 'carácter' : 'caracteres'} más`);
  if (!/[A-Z]/.test(contraseña)) faltan.push('una mayúscula');
  if (!/[a-z]/.test(contraseña)) faltan.push('una minúscula');
  if (!/[0-9]/.test(contraseña)) faltan.push('un número');
  return faltan.length ? `Le falta ${enLista(faltan)}.` : undefined;
}
