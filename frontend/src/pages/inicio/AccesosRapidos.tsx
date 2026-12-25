// Los cuatro botones del costado del inicio: llevan directo a cada parte de la app.
import { Link } from 'react-router';
import { Apple, CalendarDays, CalendarPlus, CalendarRange, ChevronRight, Lock, type LucideIcon } from 'lucide-react';

interface Acceso {
  a: string;
  titulo: string;
  texto: string;
  icono: LucideIcon;
  /** Si hace falta una cuenta para entrar. Sin sesión, el enlace lleva a iniciar sesión. */
  pideCuenta: boolean;
}

/** Cambiá el orden o los textos acá. */
export const ACCESOS: Acceso[] = [
  { a: '/alimentos', titulo: 'Alimentos', texto: 'Calorías y nutrientes de cada alimento.', icono: Apple, pideCuenta: false },
  { a: '/dietas', titulo: 'Mis dietas', texto: 'Las dietas que armaste y cuál seguís.', icono: CalendarDays, pideCuenta: true },
  { a: '/dietas/nueva', titulo: 'Armar dieta', texto: 'Repartí tus comidas en la semana.', icono: CalendarPlus, pideCuenta: true },
  { a: '/calendario', titulo: 'Calendario semanal', texto: 'Tu semana completa, día por día.', icono: CalendarRange, pideCuenta: true },
];

export function AccesosRapidos({ conSesion }: { conSesion: boolean }) {
  return (
    <nav aria-label="Accesos rápidos" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
      {ACCESOS.map(({ a, titulo, texto, icono: Icono, pideCuenta }) => {
        const bloqueado = pideCuenta && !conSesion;
        return (
          <Link
            key={a}
            to={a}
            className="group flex items-center gap-4 rounded-tarjeta bg-white p-4 shadow-tarjeta ring-1 ring-slate-900/5 transition hover:ring-marca-300"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-marca-50 text-marca-600 transition-colors group-hover:bg-marca-100">
              <Icono className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-slate-900">{titulo}</span>
              <span className="block text-sm text-slate-500">{bloqueado ? 'Necesitás una cuenta.' : texto}</span>
            </span>
            {bloqueado ? (
              <Lock className="size-4 shrink-0 text-slate-300" aria-label="Necesitás una cuenta" />
            ) : (
              <ChevronRight className="size-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-marca-600" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
