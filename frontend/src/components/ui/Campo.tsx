// Campos de formulario con etiqueta, ayuda y mensaje de error.
import { Eye, EyeOff } from 'lucide-react';
import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

const BASE =
  'block w-full rounded-xl border-0 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-sm ring-1 ring-slate-200 placeholder:text-slate-400 transition focus:ring-2 focus:ring-marca-500 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500';
const CON_ERROR = 'ring-rose-300 focus:ring-rose-500';

interface Envoltura {
  etiqueta: string;
  /** Texto gris al lado de la etiqueta, por ejemplo el formato: "(Día/Mes/Año)". */
  aclaracion?: string;
  ayuda?: ReactNode;
  error?: string;
  className?: string;
}

function Marco({ id, etiqueta, aclaracion, ayuda, error, className = '', children }: Envoltura & { id: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {etiqueta}
        {aclaracion && <span className="ml-1.5 font-normal text-slate-400">{aclaracion}</span>}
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

/** "sufijo": la unidad, escrita adentro del campo a la derecha ("kg", "cm"). */
export function Campo({ etiqueta, aclaracion, ayuda, error, className, sufijo, ...input }: Envoltura & { sufijo?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Marco id={id} etiqueta={etiqueta} aclaracion={aclaracion} ayuda={ayuda} error={error} className={className}>
      <div className="relative">
        <input id={id} aria-invalid={Boolean(error)} className={`${BASE} ${error ? CON_ERROR : ''} ${sufijo ? 'pr-11' : ''}`} {...input} />
        {sufijo && <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-sm text-slate-400">{sufijo}</span>}
      </div>
    </Marco>
  );
}

/** Campo de contraseña con un botón para mostrarla u ocultarla. */
export function CampoContraseña({ etiqueta, aclaracion, ayuda, error, className, ...input }: Envoltura & Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <Marco id={id} etiqueta={etiqueta} aclaracion={aclaracion} ayuda={ayuda} error={error} className={className}>
      <div className="relative">
        <input id={id} type={visible ? 'text' : 'password'} aria-invalid={Boolean(error)} className={`${BASE} ${error ? CON_ERROR : ''} pr-11`} {...input} />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
          className="absolute inset-y-0 right-1.5 my-auto grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </Marco>
  );
}

export function AreaTexto({ etiqueta, aclaracion, ayuda, error, className, ...area }: Envoltura & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Marco id={id} etiqueta={etiqueta} aclaracion={aclaracion} ayuda={ayuda} error={error} className={className}>
      <textarea id={id} rows={3} aria-invalid={Boolean(error)} className={`${BASE} resize-y ${error ? CON_ERROR : ''}`} {...area} />
    </Marco>
  );
}

export function Selector({ etiqueta, aclaracion, ayuda, error, className, children, ...select }: Envoltura & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Marco id={id} etiqueta={etiqueta} aclaracion={aclaracion} ayuda={ayuda} error={error} className={className}>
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
