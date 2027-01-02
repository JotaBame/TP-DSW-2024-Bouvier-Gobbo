// Los pesos del historial, uno por renglón, para cambiar el peso o la fecha de cada uno o borrarlo.
import { useState } from 'react';
import { Check, ChevronDown, Pencil, Trash2, X } from 'lucide-react';
import { perfilServicio } from '../../api/servicios';
import { mensajeDeError } from '../../hooks/useCarga';
import { erroresPorCampo } from '../../lib/errores';
import { formatearFecha, formatearNumero, hoyLocal } from '../../lib/formato';
import type { PesoRegistrado } from '../../models';
import { PESO_MAXIMO, PESO_MINIMO } from '../CamposPersonales';
import { useAvisos } from '../ui/Avisos';
import { Dialogo } from '../ui/Dialogo';

interface Props {
  /** Del más nuevo al más viejo. */
  pesos: PesoRegistrado[];
  /** Después de cambiar o borrar uno: hay que volver a traer el historial y el perfil (el peso actual puede cambiar). */
  onCambio: () => Promise<void>;
}

export function ListaPesos({ pesos, onCambio }: Props) {
  const avisar = useAvisos();
  const [editando, setEditando] = useState<number | null>(null);
  const [aBorrar, setABorrar] = useState<PesoRegistrado | null>(null);
  const [borrando, setBorrando] = useState(false);

  async function borrar() {
    if (!aBorrar) return;
    setBorrando(true);
    try {
      await perfilServicio.borrarPeso(aBorrar.id);
      avisar('exito', 'Peso borrado.');
      setABorrar(null);
      await onCambio();
    } catch (err) {
      avisar('error', mensajeDeError(err));
    } finally {
      setBorrando(false);
    }
  }

  return (
    <details className="group mt-4 rounded-xl ring-1 ring-slate-100">
      <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        Todos tus pesos ({pesos.length})
        <ChevronDown className="size-4 text-slate-400 transition group-open:rotate-180" />
      </summary>
      <ul className="divide-y divide-slate-100 px-3 pb-2">
        {pesos.map((p) =>
          editando === p.id ? (
            <EditarPeso
              key={p.id}
              peso={p}
              onCancelar={() => setEditando(null)}
              onGuardado={async () => {
                setEditando(null);
                await onCambio();
              }}
            />
          ) : (
            <li key={p.id} className="flex items-center gap-3 py-2 text-sm">
              <span className="flex-1 text-slate-600">{formatearFecha(p.fecha)}</span>
              <span className="font-medium tabular-nums text-slate-900">{formatearNumero(p.peso)} kg</span>
              <button
                type="button"
                onClick={() => setEditando(p.id)}
                aria-label={`Cambiar el peso del ${formatearFecha(p.fecha)}`}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-marca-700"
              >
                <Pencil className="size-4" />
              </button>
              {/* El único peso que queda no se borra: el perfil y las calorías diarias lo necesitan. */}
              <button
                type="button"
                onClick={() => setABorrar(p)}
                disabled={pesos.length === 1}
                title={pesos.length === 1 ? 'Es tu único peso: podés cambiarlo, pero no borrarlo' : undefined}
                aria-label={`Borrar el peso del ${formatearFecha(p.fecha)}`}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-400"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ),
        )}
      </ul>

      <Dialogo
        abierto={aBorrar !== null}
        titulo={`¿Borrar el peso del ${aBorrar ? formatearFecha(aBorrar.fecha) : ''}?`}
        textoConfirmar="Borrar"
        peligroso
        cargando={borrando}
        onConfirmar={() => void borrar()}
        onCancelar={() => setABorrar(null)}
      >
        {aBorrar && aBorrar.id === pesos[0]?.id && pesos[1] && `Tu peso actual pasa a ser ${formatearNumero(pesos[1].peso)} kg.`}
      </Dialogo>
    </details>
  );
}

/** Un renglón en modo edición: peso y fecha. Solo se manda lo que cambió. */
function EditarPeso({ peso, onCancelar, onGuardado }: { peso: PesoRegistrado; onCancelar: () => void; onGuardado: () => Promise<void> }) {
  const avisar = useAvisos();
  const [valor, setValor] = useState(String(peso.peso));
  const [fecha, setFecha] = useState(peso.fecha);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    const datos = {
      ...(Number(valor) !== peso.peso && { peso: Number(valor) }),
      ...(fecha !== peso.fecha && { fecha }),
    };
    if (Object.keys(datos).length === 0) return onCancelar();
    setGuardando(true);
    setErrores({});
    try {
      await perfilServicio.modificarPeso(peso.id, datos);
      avisar('exito', 'Peso cambiado.');
      await onGuardado();
    } catch (err) {
      setErrores(erroresPorCampo(err));
      avisar('error', mensajeDeError(err));
    } finally {
      setGuardando(false);
    }
  }

  const campo = 'rounded-lg border-0 px-2.5 py-1.5 text-sm text-slate-800 shadow-sm ring-1 ring-slate-200 focus:ring-2 focus:ring-marca-500 focus:outline-none';
  return (
    <li className="py-2 text-sm">
      {/* Enter guarda y Escape cancela, sin mandar ningún formulario de alrededor. */}
      <div
        className="flex flex-wrap items-center gap-2"
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            void guardar();
          }
          if (e.key === 'Escape') onCancelar();
        }}
      >
        <input type="date" aria-label="Fecha" max={hoyLocal()} required value={fecha} onChange={(e) => setFecha(e.target.value)} className={`${campo} flex-1`} />
        <span className="relative">
          <input
            type="number"
            aria-label="Peso en kg"
            inputMode="decimal"
            step="0.1"
            min={PESO_MINIMO}
            max={PESO_MAXIMO}
            required
            autoFocus
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            className={`${campo} w-28 pr-8`}
          />
          <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-slate-400">kg</span>
        </span>
        <button
          type="button"
          onClick={() => void guardar()}
          disabled={guardando || !valor || !fecha}
          aria-label="Guardar el peso"
          className="rounded-lg p-1.5 text-marca-700 hover:bg-marca-50 disabled:opacity-40"
        >
          <Check className="size-4" />
        </button>
        <button type="button" onClick={onCancelar} aria-label="Cancelar" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
          <X className="size-4" />
        </button>
      </div>
      {(errores.peso || errores.fecha) && <p className="mt-1 text-xs text-rose-600">{errores.peso ?? errores.fecha}</p>}
    </li>
  );
}
