// Campo numérico con botones − y + a los costados. "paso" es lo que suman o restan los botones;
// escribiendo se puede poner cualquier valor.
import { useId } from 'react';
import { Minus, Plus } from 'lucide-react';

interface Props {
  etiqueta: string;
  /** Se ve arriba del campo; si no, la etiqueta queda solo para lectores de pantalla. */
  etiquetaVisible?: boolean;
  valor: string;
  onCambio: (valor: string) => void;
  paso: number;
  /** Hasta dónde bajan los botones. Escribiendo, con decimales se acepta cualquier valor mayor a 0. */
  minimo: number;
  maximo?: number;
  sufijo?: string;
  /** Si al escribir se aceptan decimales. */
  decimales?: boolean;
}

/** Redondea para que 0,1 + 0,2 no muestre 0,30000000000000004. */
const redondear = (n: number) => Math.round(n * 100) / 100;

export function CampoConPasos({ etiqueta, etiquetaVisible = false, valor, onCambio, paso, minimo, maximo, sufijo, decimales = true }: Props) {
  const id = useId();
  const numero = Number(valor) || 0;
  const mover = (signo: 1 | -1) => {
    // Desde un valor que no cae en el paso, el primer toque lo lleva al múltiplo más cercano.
    const destino = signo === 1 ? Math.floor(numero / paso + 1e-9) * paso + paso : Math.ceil(numero / paso - 1e-9) * paso - paso;
    const acotado = Math.min(maximo ?? Infinity, Math.max(minimo, redondear(destino)));
    onCambio(String(acotado));
  };
  const boton = 'grid size-9 shrink-0 place-items-center text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 disabled:hover:bg-transparent';
  return (
    // La etiqueta va con htmlFor: si envolviera todo, se asociaría al botón − y no al campo.
    <div>
      <label htmlFor={id} className={etiquetaVisible ? 'mb-1 block text-xs font-medium text-slate-500' : 'sr-only'}>
        {etiqueta}
      </label>
      <span className="flex h-9 items-stretch overflow-hidden rounded-lg bg-white ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-marca-500">
        <button type="button" className={boton} onClick={() => mover(-1)} disabled={numero <= minimo} aria-label={`Restar ${paso} a ${etiqueta.toLowerCase()}`}>
          <Minus className="size-3.5" />
        </button>
        <span className="relative flex min-w-0 flex-1 items-center">
          <input
            id={id}
            type="number"
            inputMode={decimales ? 'decimal' : 'numeric'}
            min={decimales ? 0.01 : minimo}
            max={maximo}
            step={decimales ? 'any' : 1}
            required
            value={valor}
            onChange={(e) => onCambio(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            className={`h-full w-full min-w-0 border-0 bg-transparent text-center text-sm tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${sufijo ? 'pr-6' : ''}`}
          />
          {sufijo && <span className="pointer-events-none absolute right-1.5 text-xs text-slate-400">{sufijo}</span>}
        </span>
        <button type="button" className={boton} onClick={() => mover(1)} disabled={maximo !== undefined && numero >= maximo} aria-label={`Sumar ${paso} a ${etiqueta.toLowerCase()}`}>
          <Plus className="size-3.5" />
        </button>
      </span>
    </div>
  );
}
