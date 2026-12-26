// El código de una comida o dieta, con un botón para copiarlo y pasárselo a otro usuario.
import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

/** Cuánto se muestra "Copiado" después de copiar. */
const MOSTRAR_COPIADO_MS = 2000;

export function CodigoCompartir({ codigo, que }: { codigo: string; que: 'comida' | 'dieta' }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), MOSTRAR_COPIADO_MS);
    } catch {
      // Sin permiso para el portapapeles: el código igual queda a la vista para copiarlo a mano.
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-slate-500">Código de esta {que}:</span>
      <code className="rounded-lg bg-slate-100 px-2 py-1 font-mono font-semibold tracking-widest text-slate-900 select-all">{codigo}</code>
      <button
        type="button"
        onClick={copiar}
        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-marca-700 hover:bg-marca-50"
        aria-label={`Copiar el código ${codigo}`}
      >
        {copiado ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copiado ? 'Copiado' : 'Copiar'}
      </button>
    </div>
  );
}
