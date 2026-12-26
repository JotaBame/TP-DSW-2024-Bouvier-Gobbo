// Gráfico de línea del historial de peso, dibujado en SVG (sin librerías).
// Se adapta al ancho del contenedor porque usa viewBox.
import { useId } from 'react';
import { formatearFecha, formatearNumero } from '../../lib/formato';
import type { PesoRegistrado } from '../../models';

/** Medidas del dibujo (en unidades del viewBox) y márgenes para los textos de los ejes. */
const ANCHO = 640;
const ALTO = 240;
const MARGEN = { arriba: 16, derecha: 16, abajo: 28, izquierda: 44 };
/** Cuántos kg de aire se dejan arriba y abajo de los valores, para que la línea no toque el borde. */
const AIRE_KG = 1;
/** Cuántas rayas horizontales de referencia se dibujan. */
const RAYAS = 4;

const fechaCorta = (iso: string) => {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
};

export function GraficoPeso({ historial }: { historial: PesoRegistrado[] }) {
  const idDegradado = useId();
  // La API los manda del más nuevo al más viejo; el gráfico va de izquierda (viejo) a derecha (nuevo).
  const puntos = [...historial].reverse();
  if (puntos.length === 0) return null;

  const pesos = puntos.map((p) => p.peso);
  const minimo = Math.floor(Math.min(...pesos) - AIRE_KG);
  const maximo = Math.ceil(Math.max(...pesos) + AIRE_KG);
  const anchoUtil = ANCHO - MARGEN.izquierda - MARGEN.derecha;
  const altoUtil = ALTO - MARGEN.arriba - MARGEN.abajo;

  const x = (i: number) => MARGEN.izquierda + (puntos.length === 1 ? anchoUtil / 2 : (i / (puntos.length - 1)) * anchoUtil);
  const y = (peso: number) => MARGEN.arriba + ((maximo - peso) / (maximo - minimo)) * altoUtil;

  const linea = puntos.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.peso).toFixed(1)}`).join(' ');
  const area = `${linea} L${x(puntos.length - 1).toFixed(1)},${ALTO - MARGEN.abajo} L${x(0).toFixed(1)},${ALTO - MARGEN.abajo} Z`;
  const rayas = Array.from({ length: RAYAS + 1 }, (_, i) => minimo + ((maximo - minimo) * i) / RAYAS);
  // Fechas del eje: la primera, la del medio y la última (sin repetir).
  const indicesFechas = [...new Set([0, Math.floor((puntos.length - 1) / 2), puntos.length - 1])];

  return (
    <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} className="h-auto w-full" role="img" aria-label={`Historial de peso: de ${formatearNumero(puntos[0].peso)} kg a ${formatearNumero(pesos.at(-1)!)} kg`}>
      <defs>
        <linearGradient id={idDegradado} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-marca-500)" stopOpacity="0.25" />
          <stop offset="100%" stopColor="var(--color-marca-500)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {rayas.map((kg) => (
        <g key={kg}>
          <line x1={MARGEN.izquierda} x2={ANCHO - MARGEN.derecha} y1={y(kg)} y2={y(kg)} stroke="currentColor" className="text-slate-100" />
          <text x={MARGEN.izquierda - 8} y={y(kg)} dy="0.35em" textAnchor="end" className="fill-slate-400 text-[11px]">
            {formatearNumero(kg)}
          </text>
        </g>
      ))}

      {indicesFechas.map((i) => (
        <text key={i} x={x(i)} y={ALTO - 8} textAnchor={puntos.length === 1 ? 'middle' : i === 0 ? 'start' : i === puntos.length - 1 ? 'end' : 'middle'} className="fill-slate-400 text-[11px]">
          {fechaCorta(puntos[i].fecha)}
        </text>
      ))}

      {puntos.length > 1 && <path d={area} fill={`url(#${idDegradado})`} />}
      {puntos.length > 1 && <path d={linea} fill="none" stroke="var(--color-marca-600)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}

      {puntos.map((p, i) => (
        <circle key={p.id} cx={x(i)} cy={y(p.peso)} r={i === puntos.length - 1 ? 5 : 3.5} fill="white" stroke="var(--color-marca-600)" strokeWidth="2">
          <title>{`${formatearNumero(p.peso)} kg · ${formatearFecha(p.fecha)}`}</title>
        </circle>
      ))}
    </svg>
  );
}
