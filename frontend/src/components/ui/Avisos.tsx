// Avisos flotantes (toasts) para contar que algo salió bien o mal.
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CircleAlert, CircleCheck, X } from 'lucide-react';

/** Cuánto tiempo queda visible cada aviso, en milisegundos. */
const DURACION_AVISO_MS = 4000;

type Tipo = 'exito' | 'error';
interface Aviso {
  id: number;
  tipo: Tipo;
  texto: string;
}

const AvisosContext = createContext<(tipo: Tipo, texto: string) => void>(() => {});

export function AvisosProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);

  const quitar = useCallback((id: number) => setAvisos((lista) => lista.filter((a) => a.id !== id)), []);
  const avisar = useCallback(
    (tipo: Tipo, texto: string) => {
      const id = Date.now() + Math.random();
      setAvisos((lista) => [...lista, { id, tipo, texto }]);
      setTimeout(() => quitar(id), DURACION_AVISO_MS);
    },
    [quitar],
  );

  return (
    <AvisosContext.Provider value={avisar}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6">
        {avisos.map((a) => (
          <div
            key={a.id}
            className="aparecer pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-lg"
          >
            {a.tipo === 'exito' ? <CircleCheck className="size-5 shrink-0 text-marca-400" /> : <CircleAlert className="size-5 shrink-0 text-rose-400" />}
            <span className="flex-1">{a.texto}</span>
            <button type="button" onClick={() => quitar(a.id)} aria-label="Cerrar aviso" className="text-slate-400 hover:text-white">
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </AvisosContext.Provider>
  );
}

export const useAvisos = () => useContext(AvisosContext);
