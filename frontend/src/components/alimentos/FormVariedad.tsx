// Formulario de una variedad (solo admins): nombre de la variedad, kcal cada 100 g (o ml)
// y los nutrientes cada 100 g, que se agregan de la lista de nutrientes.
import { useState, type FormEvent } from 'react';
import { Plus, Save, X } from 'lucide-react';
import { nutrientesServicio } from '../../api/servicios';
import { useCarga } from '../../hooks/useCarga';
import { Boton } from '../ui/Boton';
import { Campo, Selector } from '../ui/Campo';
import type { UnidadAlimento } from '../../models';

/** Igual que en el backend. */
const KCAL_MAXIMAS = 10000;

export interface ValoresVariedad {
  variedad: string;
  kcalPor100g: number;
  nutrientes: { nutrienteId: number; cantidadPor100g: number }[];
}

interface Props {
  unidadMedida: UnidadAlimento;
  inicial?: ValoresVariedad;
  guardando: boolean;
  errores: Record<string, string>;
  onGuardar: (valores: ValoresVariedad) => void;
  onCancelar: () => void;
}

export function FormVariedad({ unidadMedida, inicial, guardando, errores, onGuardar, onCancelar }: Props) {
  const { datos: todos } = useCarga(() => nutrientesServicio.listar(), []);
  const [variedad, setVariedad] = useState(inicial?.variedad ?? '');
  const [kcal, setKcal] = useState(inicial ? String(inicial.kcalPor100g) : '');
  const [nutrientes, setNutrientes] = useState(inicial?.nutrientes.map((n) => ({ nutrienteId: n.nutrienteId, cantidad: String(n.cantidadPor100g) })) ?? []);
  const [aAgregar, setAAgregar] = useState('');
  const base = unidadMedida === 'ml' ? '100 ml' : '100 g';
  const usados = new Set(nutrientes.map((n) => n.nutrienteId));
  const disponibles = (todos ?? []).filter((n) => !usados.has(n.id));
  const nombreDe = (id: number) => todos?.find((n) => n.id === id);

  function agregar() {
    if (!aAgregar) return;
    setNutrientes([...nutrientes, { nutrienteId: Number(aAgregar), cantidad: '' }]);
    setAAgregar('');
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    onGuardar({
      variedad,
      kcalPor100g: Number(kcal),
      nutrientes: nutrientes.map((n) => ({ nutrienteId: n.nutrienteId, cantidadPor100g: Number(n.cantidad) })),
    });
  }

  return (
    <form onSubmit={enviar} className="space-y-4 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Variedad" required maxLength={100} value={variedad} onChange={(e) => setVariedad(e.target.value)} error={errores.variedad} placeholder="Ecuatoriana" />
        <Campo
          etiqueta={`Kcal cada ${base}`}
          type="number"
          inputMode="numeric"
          step="1"
          min="0"
          max={KCAL_MAXIMAS}
          required
          value={kcal}
          onChange={(e) => setKcal(e.target.value)}
          error={errores.kcalPor100g}
        />
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-slate-700">Nutrientes cada {base}</legend>
        {nutrientes.length === 0 && <p className="text-sm text-slate-500">Sin nutrientes cargados.</p>}
        {nutrientes.map((n, i) => {
          const nutriente = nombreDe(n.nutrienteId);
          return (
            <div key={n.nutrienteId} className="flex items-end gap-2">
              <Campo
                etiqueta={nutriente ? `${nutriente.nombre} (${nutriente.unidadMedida})` : 'Nutriente'}
                type="number"
                inputMode="decimal"
                step="0.001"
                min="0"
                required
                value={n.cantidad}
                onChange={(e) => setNutrientes(nutrientes.map((m, j) => (j === i ? { ...m, cantidad: e.target.value } : m)))}
                className="flex-1"
              />
              <Boton type="button" variante="fantasma" aria-label={`Sacar ${nutriente?.nombre ?? 'nutriente'}`} onClick={() => setNutrientes(nutrientes.filter((_, j) => j !== i))}>
                <X className="size-4" />
              </Boton>
            </div>
          );
        })}
        {errores.nutrientes && <p className="text-sm text-rose-600">{errores.nutrientes}</p>}
        {disponibles.length > 0 && (
          <div className="flex items-end gap-2">
            <Selector etiqueta="Agregar un nutriente" value={aAgregar} onChange={(e) => setAAgregar(e.target.value)} className="flex-1">
              <option value="">Elegí uno</option>
              {disponibles.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.nombre}
                </option>
              ))}
            </Selector>
            <Boton type="button" variante="secundario" icono={<Plus className="size-4" />} onClick={agregar} disabled={!aAgregar}>
              Agregar
            </Boton>
          </div>
        )}
      </fieldset>

      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={onCancelar}>
          Cancelar
        </Boton>
        <Boton type="submit" cargando={guardando} icono={<Save className="size-4" />}>
          Guardar variedad
        </Boton>
      </div>
    </form>
  );
}
