// Campo para elegir un nutriente escribiendo su nombre: sugiere los que coinciden mientras se escribe.
import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import { FlaskConical, X } from 'lucide-react';
import { nutrientesServicio } from '../api/servicios';
import { useCarga } from '../hooks/useCarga';
import { normalizar } from '../lib/texto';

/** Cuántas sugerencias se muestran como mucho. */
const MAXIMO_SUGERENCIAS = 8;

interface Props {
  etiqueta: string;
  /** Id del nutriente elegido, o '' si ninguno. */
  valor: string;
  onCambio: (idNutriente: string) => void;
  deshabilitado?: boolean;
  ayudaDeshabilitado?: string;
}

export function BuscadorNutriente({ etiqueta, valor, onCambio, deshabilitado = false, ayudaDeshabilitado }: Props) {
  const id = useId();
  const { datos: nutrientes } = useCarga(() => nutrientesServicio.listar(), []);
  const [texto, setTexto] = useState('');
  const [abierto, setAbierto] = useState(false);
  const [resaltado, setResaltado] = useState(0);
  const elegido = nutrientes?.find((n) => String(n.id) === valor);

  const sugerencias = useMemo(() => {
    const buscado = normalizar(texto);
    return (nutrientes ?? []).filter((n) => normalizar(n.nombre).includes(buscado)).slice(0, MAXIMO_SUGERENCIAS);
  }, [nutrientes, texto]);

  function elegir(idNutriente: number) {
    onCambio(String(idNutriente));
    setTexto('');
    setAbierto(false);
  }

  function teclas(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAbierto(true);
      setResaltado((r) => Math.min(r + 1, sugerencias.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setResaltado((r) => Math.max(r - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (abierto && sugerencias[resaltado]) elegir(sugerencias[resaltado].id);
    } else if (e.key === 'Escape') {
      setAbierto(false);
    }
  }

  return (
    <div className={deshabilitado ? 'opacity-50' : ''}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {etiqueta}
      </label>
      {elegido ? (
        <div className="flex h-[42px] items-center justify-between gap-2 rounded-xl bg-marca-50 px-3.5 text-sm text-marca-800 ring-1 ring-marca-200">
          <span className="flex items-center gap-2 font-medium">
            <FlaskConical className="size-4" /> {elegido.nombre}
          </span>
          <button type="button" onClick={() => onCambio('')} aria-label={`Sacar el filtro de ${elegido.nombre}`} className="rounded-lg p-1 hover:bg-marca-100">
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <input
            id={id}
            role="combobox"
            aria-expanded={abierto}
            aria-controls={`${id}-lista`}
            aria-autocomplete="list"
            autoComplete="off"
            disabled={deshabilitado}
            placeholder={deshabilitado ? ayudaDeshabilitado : 'Proteínas, hierro, vitamina C...'}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              setAbierto(true);
              setResaltado(0);
            }}
            onFocus={() => setAbierto(true)}
            onBlur={() => window.setTimeout(() => setAbierto(false), 150)}
            onKeyDown={teclas}
            className="block w-full rounded-xl border-0 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-sm ring-1 ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-marca-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
          />
          {abierto && !deshabilitado && sugerencias.length > 0 && (
            <ul id={`${id}-lista`} role="listbox" className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-xl bg-white p-1 shadow-lg ring-1 ring-slate-200">
              {sugerencias.map((n, i) => (
                <li
                  key={n.id}
                  role="option"
                  aria-selected={i === resaltado}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    elegir(n.id);
                  }}
                  onMouseEnter={() => setResaltado(i)}
                  className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm ${i === resaltado ? 'bg-marca-50 text-marca-800' : 'text-slate-700'}`}
                >
                  {n.nombre}
                  <span className="text-xs text-slate-400">{n.unidadMedida}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
