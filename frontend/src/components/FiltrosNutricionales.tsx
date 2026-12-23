// Filtros del modelo de dominio: vegano, vegetariano y por micro o macronutriente.
// Los usan el listado de comidas y el de alimentos.
import { Search } from 'lucide-react';
import { nutrientesServicio } from '../api/servicios';
import { useCarga } from '../hooks/useCarga';
import { Campo, Casilla, Selector } from './ui/Campo';
import { NOMBRE_TIPO } from '../lib/formato';
import type { TipoNutriente } from '../models';

export interface ValoresFiltro {
  nombre: string;
  vegano: boolean;
  vegetariano: boolean;
  nutriente: string; // id del nutriente, '' = todos
}

export const FILTRO_VACIO: ValoresFiltro = { nombre: '', vegano: false, vegetariano: false, nutriente: '' };

interface Props {
  valores: ValoresFiltro;
  onCambio: (valores: ValoresFiltro) => void;
  placeholder: string;
}

export function FiltrosNutricionales({ valores, onCambio, placeholder }: Props) {
  const { datos: nutrientes } = useCarga(() => nutrientesServicio.listar(), []);
  const cambiar = <K extends keyof ValoresFiltro>(clave: K, valor: ValoresFiltro[K]) => onCambio({ ...valores, [clave]: valor });
  const tipos: TipoNutriente[] = ['macro', 'micro'];

  return (
    <div className="mb-6 grid gap-3 rounded-tarjeta bg-white p-4 ring-1 ring-slate-200 sm:grid-cols-[1fr_14rem] sm:items-end">
      <div className="relative">
        <Campo etiqueta="Buscar" placeholder={placeholder} value={valores.nombre} onChange={(e) => cambiar('nombre', e.target.value)} className="[&_input]:pl-9" />
        <Search className="pointer-events-none absolute bottom-3 left-3 size-4 text-slate-400" />
      </div>
      <Selector etiqueta="Con el nutriente" value={valores.nutriente} onChange={(e) => cambiar('nutriente', e.target.value)}>
        <option value="">Cualquiera</option>
        {tipos.map((tipo) => (
          <optgroup key={tipo} label={NOMBRE_TIPO[tipo]}>
            {(nutrientes ?? [])
              .filter((n) => n.tipo === tipo)
              .map((n) => (
                <option key={n.id} value={n.id}>
                  {n.nombre}
                </option>
              ))}
          </optgroup>
        ))}
      </Selector>
      <div className="flex gap-5 sm:col-span-2">
        <Casilla etiqueta="Vegano" checked={valores.vegano} onChange={(e) => cambiar('vegano', e.target.checked)} />
        <Casilla etiqueta="Vegetariano" checked={valores.vegetariano} onChange={(e) => cambiar('vegetariano', e.target.checked)} />
      </div>
    </div>
  );
}
