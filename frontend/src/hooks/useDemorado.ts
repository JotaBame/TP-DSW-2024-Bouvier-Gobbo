import { useEffect, useState } from 'react';

/** Milisegundos que se espera después de la última tecla antes de buscar. */
const DEMORA_BUSQUEDA_MS = 300;

/** Devuelve el valor recién cuando deja de cambiar por un rato (para no pedir en cada tecla). */
export function useDemorado<T>(valor: T, demora = DEMORA_BUSQUEDA_MS): T {
  const [demorado, setDemorado] = useState(valor);
  useEffect(() => {
    const t = window.setTimeout(() => setDemorado(valor), demora);
    return () => window.clearTimeout(t);
  }, [valor, demora]);
  return demorado;
}
