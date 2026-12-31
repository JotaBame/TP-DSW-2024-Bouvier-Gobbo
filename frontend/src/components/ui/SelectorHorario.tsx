// Elegir un horario (HH:MM): se escribe a mano o se mueve con las flechas de la hora y de los minutos.
import { useId, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  etiqueta: string;
  etiquetaVisible?: boolean;
  /** "HH:MM" en 24 horas. */
  valor: string;
  onCambio: (valor: string) => void;
}

const dosCifras = (n: number) => String(n).padStart(2, '0');

function partes(valor: string): [number, number] {
  const [h, m] = valor.split(':').map(Number);
  return [Number.isFinite(h) ? h : 0, Number.isFinite(m) ? m : 0];
}

export function SelectorHorario({ etiqueta, etiquetaVisible = false, valor, onCambio }: Props) {
  const id = useId();
  const [hora, minuto] = partes(valor);
  const poner = (h: number, m: number) => onCambio(`${dosCifras((h + 24) % 24)}:${dosCifras((m + 60) % 60)}`);
  // Al escribir se aceptan solo cifras, hasta el máximo de cada parte.
  const escribir = (texto: string, maximo: number) => Math.min(maximo, Number(texto.replace(/\D/g, '').slice(-2)) || 0);
  /** Flechas arriba y abajo del teclado: suman o restan 1. */
  const conTeclas = (mover: (signo: 1 | -1) => void) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') e.preventDefault();
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      mover(e.key === 'ArrowUp' ? 1 : -1);
    }
  };
  const flecha = 'grid h-full w-6 place-items-center text-slate-400 transition hover:bg-slate-100 hover:text-slate-800';
  const parte = 'h-full w-7 border-0 bg-transparent p-0 text-center text-sm tabular-nums focus:bg-marca-50 focus:outline-none';
  return (
    <div role="group" aria-labelledby={id}>
      <span id={id} className={etiquetaVisible ? 'mb-1 block text-xs font-medium text-slate-500' : 'sr-only'}>
        {etiqueta}
      </span>
      <span className="inline-flex h-9 items-stretch overflow-hidden rounded-lg bg-white ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-marca-500">
        <button type="button" className={flecha} onClick={() => poner(hora - 1, minuto)} aria-label="Una hora antes">
          <ChevronLeft className="size-3.5" />
        </button>
        <input
          aria-label="Hora"
          inputMode="numeric"
          value={dosCifras(hora)}
          onFocus={(e) => e.target.select()}
          onChange={(e) => poner(escribir(e.target.value, 23), minuto)}
          onKeyDown={conTeclas((signo) => poner(hora + signo, minuto))}
          className={parte}
        />
        <button type="button" className={flecha} onClick={() => poner(hora + 1, minuto)} aria-label="Una hora después">
          <ChevronRight className="size-3.5" />
        </button>
        <span className="grid place-items-center px-0.5 text-sm text-slate-400">:</span>
        <button type="button" className={flecha} onClick={() => poner(hora, minuto - 1)} aria-label="Un minuto antes">
          <ChevronLeft className="size-3.5" />
        </button>
        <input
          aria-label="Minutos"
          inputMode="numeric"
          value={dosCifras(minuto)}
          onFocus={(e) => e.target.select()}
          onChange={(e) => poner(hora, escribir(e.target.value, 59))}
          onKeyDown={conTeclas((signo) => poner(hora, minuto + signo))}
          className={parte}
        />
        <button type="button" className={flecha} onClick={() => poner(hora, minuto + 1)} aria-label="Un minuto después">
          <ChevronRight className="size-3.5" />
        </button>
      </span>
    </div>
  );
}
