// Formulario de un tipo de alimento (solo admins): nombre, cómo se mide, porción y si es vegano o vegetariano.
import { useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { Boton } from '../ui/Boton';
import { Campo, Casilla, Selector } from '../ui/Campo';
import { NOMBRE_UNIDAD } from '../../lib/formato';
import type { DatosTipoAlimento, UnidadAlimento } from '../../models';

/** Porción por defecto, igual que en el backend: 100 g o 100 ml. */
const PORCION_POR_DEFECTO = 100;

interface Props {
  inicial?: DatosTipoAlimento;
  guardando: boolean;
  errores: Record<string, string>;
  textoGuardar: string;
  onGuardar: (datos: DatosTipoAlimento) => void;
  onCancelar?: () => void;
}

export function FormTipoAlimento({ inicial, guardando, errores, textoGuardar, onGuardar, onCancelar }: Props) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? '');
  const [unidad, setUnidad] = useState<UnidadAlimento>(inicial?.unidadMedida ?? 'g');
  const [porcion, setPorcion] = useState(String(inicial?.porcionReferencia ?? PORCION_POR_DEFECTO));
  const [vegano, setVegano] = useState(inicial?.esVegano ?? false);
  const [vegetariano, setVegetariano] = useState(inicial?.esVegetariano ?? false);

  function enviar(e: FormEvent) {
    e.preventDefault();
    onGuardar({ nombre, unidadMedida: unidad, porcionReferencia: Number(porcion), esVegano: vegano, esVegetariano: vegano || vegetariano });
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo etiqueta="Nombre" required maxLength={100} value={nombre} onChange={(e) => setNombre(e.target.value)} error={errores.nombre} placeholder="Banana" />
        <Selector etiqueta="Se mide en" value={unidad} onChange={(e) => setUnidad(e.target.value as UnidadAlimento)} error={errores.unidadMedida}>
          {Object.entries(NOMBRE_UNIDAD).map(([valor, texto]) => (
            <option key={valor} value={valor}>
              {texto}
            </option>
          ))}
        </Selector>
        <Campo
          etiqueta={unidad === 'unidad' ? 'Cuánto pesa una unidad (g)' : `Porción (${unidad})`}
          type="number"
          inputMode="decimal"
          step="0.1"
          min="0.1"
          max="10000"
          required
          value={porcion}
          onChange={(e) => setPorcion(e.target.value)}
          error={errores.porcionReferencia}
          ayuda={unidad === 'unidad' ? 'El peso promedio de una unidad.' : 'La porción que se muestra junto a los 100.'}
        />
      </div>
      <div className="flex flex-wrap gap-5">
        <Casilla etiqueta="Vegano" checked={vegano} onChange={(e) => setVegano(e.target.checked)} />
        <Casilla etiqueta="Vegetariano" checked={vegano || vegetariano} disabled={vegano} onChange={(e) => setVegetariano(e.target.checked)} />
      </div>
      {errores.esVegetariano && <p className="text-sm text-rose-600">{errores.esVegetariano}</p>}
      <div className="flex justify-end gap-2">
        {onCancelar && (
          <Boton type="button" variante="secundario" onClick={onCancelar}>
            Cancelar
          </Boton>
        )}
        <Boton type="submit" cargando={guardando} icono={<Save className="size-4" />}>
          {textoGuardar}
        </Boton>
      </div>
    </form>
  );
}
