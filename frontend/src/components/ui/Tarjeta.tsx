import type { HTMLAttributes, ReactNode } from 'react';

export function Tarjeta({ className = '', children, ...resto }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`rounded-tarjeta bg-white shadow-tarjeta ring-1 ring-slate-900/5 ${className}`} {...resto}>
      {children}
    </div>
  );
}

/** "alLado": algo chico que va pegado al título, como una insignia. */
export function EncabezadoPagina({ titulo, alLado, descripcion, acciones }: { titulo: string; alLado?: ReactNode; descripcion?: ReactNode; acciones?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{titulo}</h1>
          {alLado}
        </div>
        {descripcion && <div className="mt-1 text-sm text-slate-500">{descripcion}</div>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
    </div>
  );
}

type Tono = 'verde' | 'gris' | 'ambar' | 'rojo' | 'azul';
const TONOS: Record<Tono, string> = {
  verde: 'bg-marca-50 text-marca-700 ring-marca-600/20',
  gris: 'bg-slate-100 text-slate-600 ring-slate-500/10',
  ambar: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  rojo: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  azul: 'bg-sky-50 text-sky-700 ring-sky-600/20',
};

export function Insignia({ tono = 'gris', children }: { tono?: Tono; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${TONOS[tono]}`}>{children}</span>;
}

export function MensajeError({ mensaje, onReintentar }: { mensaje: string; onReintentar?: () => void }) {
  return (
    <div role="alert" className="flex items-start justify-between gap-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700 ring-1 ring-rose-200">
      <span>{mensaje}</span>
      {onReintentar && (
        <button type="button" onClick={onReintentar} className="shrink-0 font-medium underline underline-offset-2">
          Reintentar
        </button>
      )}
    </div>
  );
}

export function EstadoVacio({ icono, titulo, texto, accion }: { icono: ReactNode; titulo: string; texto?: string; accion?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-tarjeta border-2 border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
      <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-marca-50 text-marca-600">{icono}</div>
      <h3 className="font-medium text-slate-900">{titulo}</h3>
      {texto && <p className="mt-1 max-w-sm text-sm text-slate-500">{texto}</p>}
      {accion && <div className="mt-5">{accion}</div>}
    </div>
  );
}
