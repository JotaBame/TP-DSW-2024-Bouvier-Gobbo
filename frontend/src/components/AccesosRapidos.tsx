// Los botones del costado del inicio: Consultar alimentos, Mis comidas, Mis dietas, Armar dieta y Calendario semanal.
// Sin sesión, los que piden cuenta llevan a crear una.
import { Link } from 'react-router';
import { Apple, CalendarPlus, CalendarRange, ChevronRight, ClipboardList, UtensilsCrossed, type LucideIcon } from 'lucide-react';

interface Acceso {
  a: string;
  texto: string;
  icono: LucideIcon;
  /** Si necesita una cuenta: sin sesión lleva a crear una. */
  pideCuenta: boolean;
}

const ACCESOS: Acceso[] = [
  { a: '/alimentos', texto: 'Consultar alimentos', icono: Apple, pideCuenta: false },
  { a: '/comidas', texto: 'Mis comidas', icono: UtensilsCrossed, pideCuenta: true },
  { a: '/dietas', texto: 'Mis dietas', icono: ClipboardList, pideCuenta: true },
  { a: '/dietas/nueva', texto: 'Armar dieta', icono: CalendarPlus, pideCuenta: true },
  { a: '/calendario', texto: 'Calendario semanal', icono: CalendarRange, pideCuenta: true },
];

export function AccesosRapidos({ conSesion }: { conSesion: boolean }) {
  return (
    <nav aria-label="Accesos rápidos" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
      {ACCESOS.map(({ a, texto, icono: Icono, pideCuenta }) => (
        <Link
          key={a}
          to={pideCuenta && !conSesion ? '/registro' : a}
          className="group flex items-center gap-3 rounded-tarjeta bg-white p-4 ring-1 ring-slate-200 transition hover:ring-marca-300 hover:shadow-sm"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-marca-50 text-marca-700 transition group-hover:bg-marca-100">
            <Icono className="size-5" />
          </span>
          <span className="min-w-0 flex-1 font-medium text-slate-900">{texto}</span>
          <ChevronRight className="size-4 text-slate-300 transition group-hover:text-marca-600" />
        </Link>
      ))}
    </nav>
  );
}
