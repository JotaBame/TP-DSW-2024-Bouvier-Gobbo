import { ErrorApi } from '../api/cliente';

/** Pasa los errores de validación de la API a un objeto { campo: mensaje } para los formularios. */
export function erroresPorCampo(e: unknown): Record<string, string> {
  if (!(e instanceof ErrorApi) || !e.detalles) return {};
  return Object.fromEntries(e.detalles.map((d) => [d.campo, d.problema]));
}
