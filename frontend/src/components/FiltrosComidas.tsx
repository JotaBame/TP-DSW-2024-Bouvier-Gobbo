// Filtros del listado de comidas: por nombre (aunque sea parte de una palabra), vegana y vegetariana.
import { Search } from 'lucide-react';
import { Casilla } from './ui/Campo';

export interface ValoresFiltro {
  nombre: string;
  vegano: boolean;
  vegetariano: boolean;
}

export const FILTRO_VACIO: ValoresFiltro = { nombre: '', vegano: false, vegetariano: false };

interface Props {
  valores: ValoresFiltro;
  onCambio: (valores: ValoresFiltro) => void;
  placeholder: string;
}

export function FiltrosComidas({ valores, onCambio, placeholder }: Props) {
  const cambiar = <K extends keyof ValoresFiltro>(clave: K, valor: ValoresFiltro[K]) => onCambio({ ...valores, [clave]: valor });
  return (
    <div className="mb-6 space-y-5 rounded-tarjeta bg-white p-4 shadow-tarjeta ring-1 ring-slate-900/5">
      <div className="relative">
        <label htmlFor="buscar-comida" className="sr-only">
          Buscar
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-slate-400" />
        <input
          id="buscar-comida"
          type="search"
          placeholder={placeholder}
          value={valores.nombre}
          onChange={(e) => cambiar('nombre', e.target.value)}
          className="block w-full rounded-xl border-0 bg-white py-3 pr-3 pl-11 text-base text-slate-800 shadow-sm ring-1 ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-marca-500 focus:outline-none"
        />
      </div>
      <div className="flex justify-left gap-5">
        <Casilla etiqueta="Vegana" checked={valores.vegano} onChange={(e) => cambiar('vegano', e.target.checked)} />
        <Casilla etiqueta="Vegetariana" checked={valores.vegetariano} onChange={(e) => cambiar('vegetariano', e.target.checked)} />
      </div>
    </div>
  );
}
