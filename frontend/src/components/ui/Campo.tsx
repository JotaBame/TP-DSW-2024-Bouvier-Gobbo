// Campos de formulario con etiqueta, ayuda y mensaje de error.
import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

const BASE =
  'block w-full rounded-xl border-0 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-sm ring-1 ring-slate-200 placeholder:text-slate-400 transition focus:ring-2 focus:ring-marca-500 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500';
const CON_ERROR = 'ring-rose-300 focus:ring-rose-500';

interface Envoltura {
  etiqueta: string;
  ayuda?: ReactNode;
  error?: string;
  className?: string;
}

function Marco({ id, etiqueta, ayuda, error, className = '', children }: Envoltura & { id: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {etiqueta}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs text-rose-600">{error}</p>
      ) : ayuda ? (
        <p className="mt-1.5 text-xs text-slate-500">{ayuda}</p>
      ) : null}
    </div>
  );
}

export function Campo({ etiqueta, ayuda, error, className, ...input }: Envoltura & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Marco id={id} etiqueta={etiqueta} ayuda={ayuda} error={error} className={className}>
      <input id={id} aria-invalid={Boolean(error)} className={`${BASE} ${error ? CON_ERROR : ''}`} {...input} />
    </Marco>
  );
}

export function AreaTexto({ etiqueta, ayuda, error, className, ...area }: Envoltura & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Marco id={id} etiqueta={etiqueta} ayuda={ayuda} error={error} className={className}>
      <textarea id={id} rows={3} aria-invalid={Boolean(error)} className={`${BASE} resize-y ${error ? CON_ERROR : ''}`} {...area} />
    </Marco>
  );
}

export function Selector({ etiqueta, ayuda, error, className, children, ...select }: Envoltura & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Marco id={id} etiqueta={etiqueta} ayuda={ayuda} error={error} className={className}>
      <select id={id} aria-invalid={Boolean(error)} className={`${BASE} pr-8 ${error ? CON_ERROR : ''}`} {...select}>
        {children}
      </select>
    </Marco>
  );
}

export function Casilla({ etiqueta, ...input }: { etiqueta: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700 select-none">
      <input type="checkbox" className="size-4 rounded border-slate-300 accent-marca-600" {...input} />
      {etiqueta}
    </label>
  );
}
