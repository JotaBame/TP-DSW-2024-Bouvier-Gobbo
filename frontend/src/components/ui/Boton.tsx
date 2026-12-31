import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { Spinner } from './Cargando';

type Variante = 'primario' | 'secundario' | 'fantasma' | 'peligro' | 'sobreColor' | 'blanco';
type Tamanio = 'sm' | 'md' | 'lg';

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-marca-600 text-white shadow-sm hover:bg-marca-700 active:bg-marca-800',
  secundario: 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300',
  fantasma: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  peligro: 'bg-rose-600 text-white shadow-sm hover:bg-rose-700',
  /** Para usar sobre un fondo verde u oscuro. */
  sobreColor: 'bg-white/15 text-white ring-1 ring-white/30 hover:bg-white/25',
  /** La acción principal sobre un fondo verde. */
  blanco: 'bg-white text-marca-700 shadow-sm hover:bg-marca-50',
};

const TAMANIOS: Record<Tamanio, string> = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-5 text-base gap-2',
};

/** Clases comunes de Boton y BotonEnlace, para que se vean iguales. */
function clasesBoton(variante: Variante, tamanio: Tamanio, className: string) {
  return `inline-flex items-center justify-center whitespace-nowrap rounded-xl font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTES[variante]} ${TAMANIOS[tamanio]} ${className}`;
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamanio?: Tamanio;
  icono?: ReactNode;
  cargando?: boolean;
}

export function Boton({ variante = 'primario', tamanio = 'md', icono, cargando, disabled, className = '', children, ...resto }: Props) {
  return (
    <button type="button" disabled={disabled || cargando} className={clasesBoton(variante, tamanio, className)} {...resto}>
      {cargando ? <Spinner className="size-4" /> : icono}
      {children}
    </button>
  );
}

interface PropsEnlace extends LinkProps {
  variante?: Variante;
  tamanio?: Tamanio;
  icono?: ReactNode;
}

/**
 * Un enlace que se ve como Boton. Se usa en lugar de poner un Boton adentro de un Link:
 * un botón dentro de un enlace no es HTML válido y en algunos navegadores el clic no navega.
 */
export function BotonEnlace({ variante = 'primario', tamanio = 'md', icono, className = '', children, ...resto }: PropsEnlace) {
  return (
    <Link className={clasesBoton(variante, tamanio, className)} {...resto}>
      {icono}
      {children}
    </Link>
  );
}
