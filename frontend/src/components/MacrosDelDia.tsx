// Proteínas, carbohidratos y grasas de un día, debajo de las kcal: cuánto hay contra cuánto hace falta.
// Sin "actual" muestra solo lo que hace falta. "enFila": los tres uno al lado del otro (en pantallas anchas).
import { formatearNumero } from '../lib/formato';
import { MACROS, type ClaveMacro } from '../lib/macros';

interface Props {
  objetivo: Record<ClaveMacro, number>;
  actual?: Record<ClaveMacro, number>;
  enFila?: boolean;
  className?: string;
}

export function MacrosDelDia({ objetivo, actual, enFila = false, className = '' }: Props) {
  if (!actual) {
    return (
      <p className={`flex flex-wrap gap-x-4 gap-y-1 text-sm ${className}`}>
        {MACROS.map((m) => (
          <span key={m.clave} className={`font-medium ${m.texto}`}>
            {m.nombre} {formatearNumero(Math.round(objetivo[m.clave]))} g
          </span>
        ))}
      </p>
    );
  }
  return (
    <dl className={`grid gap-2 text-sm ${enFila ? 'sm:grid-cols-3 sm:gap-x-6' : ''} ${className}`}>
      {MACROS.map((m) => {
        const porcentaje = objetivo[m.clave] > 0 ? Math.min(100, (actual[m.clave] / objetivo[m.clave]) * 100) : 0;
        return (
          <div key={m.clave}>
            <div className="flex justify-between gap-3">
              <dt className={`font-medium ${m.texto}`}>{m.nombre}</dt>
              <dd className="tabular-nums text-slate-700">
                {formatearNumero(Math.round(actual[m.clave]))} de {formatearNumero(Math.round(objetivo[m.clave]))} g
              </dd>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden>
              <div className={`h-full rounded-full ${m.barra}`} style={{ width: `${porcentaje}%` }} />
            </div>
          </div>
        );
      })}
    </dl>
  );
}
