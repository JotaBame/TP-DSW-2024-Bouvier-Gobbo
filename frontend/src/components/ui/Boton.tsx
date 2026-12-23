import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Spinner } from './Cargando';

type Variante = 'primario' | 'secundario' | 'fantasma' | 'peligro';
type Tamanio = 'sm' | 'md';

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-marca-600 text-white shadow-sm hover:bg-marca-700 active:bg-marca-800',
  secundario: 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300',
  fantasma: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  peligro: 'bg-rose-600 text-white shadow-sm hover:bg-rose-700',
};

const TAMANIOS: Record<Tamanio, string> = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamanio?: Tamanio;
  icono?: ReactNode;
  cargando?: boolean;
}

export function Boton({ variante = 'primario', tamanio = 'md', icono, cargando, disabled, className = '', children, ...resto }: Props) {
  return (
    <button
      type="button"
      disabled={disabled || cargando}
      className={`inline-flex items-center justify-center rounded-xl font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTES[variante]} ${TAMANIOS[tamanio]} ${className}`}
      {...resto}
    >
      {cargando ? <Spinner className="size-4" /> : icono}
      {children}
    </button>
  );
}
