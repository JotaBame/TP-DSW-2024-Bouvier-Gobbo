// Avisos flotantes (toasts) para contar que algo salió bien o mal.
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CircleAlert, CircleCheck, TriangleAlert, X } from 'lucide-react';

/** Cuánto tiempo queda visible cada aviso, en milisegundos. Las advertencias, un poco más, porque se leen. */
const DURACION_AVISO_MS = 4000;
const DURACION_ADVERTENCIA_MS = 8000;

/** "advertencia": algo para tener en cuenta que no impidió guardar (por ejemplo, el aviso del margen de calorías). */
type Tipo = 'exito' | 'error' | 'advertencia';

const ICONO: Record<Tipo, ReactNode> = {
  exito: <CircleCheck className="size-5 shrink-0 text-marca-400" />,
  error: <CircleAlert className="size-5 shrink-0 text-rose-400" />,
  advertencia: <TriangleAlert className="size-5 shrink-0 text-amber-400" />,
};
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
      setTimeout(() => quitar(id), tipo === 'advertencia' ? DURACION_ADVERTENCIA_MS : DURACION_AVISO_MS);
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
            {ICONO[a.tipo]}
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
