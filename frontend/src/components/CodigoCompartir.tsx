// Botón para copiar el código de una comida o dieta y pasárselo a otro usuario. El código lleva adentro
// la comida o la dieta entera (cientos de caracteres), así que no se muestra: se copia.
import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';

/** Cuánto se muestra "Copiado" después de copiar. */
const MOSTRAR_COPIADO_MS = 2000;

export function CodigoCompartir({ codigo, que }: { codigo: string; que: 'comida' | 'dieta' }) {
  const [copiado, setCopiado] = useState(false);
  const [aMano, setAMano] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), MOSTRAR_COPIADO_MS);
    } catch {
      // Sin permiso para el portapapeles: se muestra el código para copiarlo a mano.
      setAMano(true);
    }
  }

  return (
    <div className="text-sm">
      <button type="button" onClick={copiar} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-medium text-marca-700 ring-1 ring-marca-200 hover:bg-marca-50">
        {copiado ? <Check className="size-4" /> : <Share2 className="size-4" />}
        {copiado ? 'Código copiado' : `Copiar código de ${que}`}
      </button>
      {aMano && (
        <textarea
          readOnly
          aria-label={`Código de esta ${que}`}
          value={codigo}
          rows={3}
          onFocus={(e) => e.target.select()}
          className="mt-2 block w-full max-w-xl rounded-lg bg-slate-100 p-2 font-mono text-xs break-all text-slate-700"
        />
      )}
    </div>
  );
}
