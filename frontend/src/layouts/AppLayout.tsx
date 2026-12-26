// Estructura de la app logueada: barra lateral en pantallas grandes y
// barra inferior en el celular (mobile-first).
import { NavLink, Outlet } from 'react-router';
import { Apple, CalendarDays, CircleUserRound, FlaskConical, LogOut, Sun, Users, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { useSesion } from '../auth/SesionContext';
import { FuenteDatos } from '../components/FuenteDatos';
import type { Rol } from '../models';

interface Enlace {
  a: string;
  texto: string;
  icono: LucideIcon;
}

const MENU: Record<Rol, Enlace[]> = {
  usuario: [
    { a: '/', texto: 'Hoy', icono: Sun },
    { a: '/comidas', texto: 'Comidas', icono: UtensilsCrossed },
    { a: '/dietas', texto: 'Dietas', icono: CalendarDays },
    { a: '/alimentos', texto: 'Alimentos', icono: Apple },
    { a: '/perfil', texto: 'Perfil', icono: CircleUserRound },
  ],
  admin: [
    { a: '/alimentos', texto: 'Alimentos', icono: Apple },
    { a: '/admin/nutrientes', texto: 'Nutrientes', icono: FlaskConical },
    { a: '/admin/usuarios', texto: 'Usuarios', icono: Users },
    { a: '/perfil', texto: 'Perfil', icono: CircleUserRound },
  ],
};

export function Logo({ claro = false }: { claro?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <img src="/favicon.svg" alt="" className="size-8" />
      <span className={`text-lg font-semibold tracking-tight ${claro ? 'text-white' : 'text-slate-900'}`}>
        Bizz <span className="text-marca-600">Fitness</span>
      </span>
    </div>
  );
}

export function AppLayout() {
  const { usuario, cerrarSesion } = useSesion();
  if (!usuario) return null;
  const enlaces = MENU[usuario.rol];

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      {/* Barra lateral (desde LG) */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-slate-200 bg-white px-4 py-6 lg:flex">
        <div className="px-2">
          <Logo />
        </div>
        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {enlaces.map(({ a, texto, icono: Icono }) => (
            <NavLink
              key={a}
              to={a}
              end={a === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? 'bg-marca-50 text-marca-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icono className="size-5" />
              {texto}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-100 pt-4">
          <div className="px-3 text-sm">
            <div className="font-medium text-slate-900">
              {usuario.nombres} {usuario.apellido}
            </div>
            <div className="truncate text-xs text-slate-500">{usuario.email}</div>
          </div>
          <button
            type="button"
            onClick={cerrarSesion}
            className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <LogOut className="size-5" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col">
        {/* Barra superior (celular y tablet) */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur lg:hidden">
          <Logo />
          <button type="button" onClick={cerrarSesion} aria-label="Cerrar sesión" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100">
            <LogOut className="size-5" />
          </button>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-6 sm:px-6 lg:px-10 lg:pt-10 lg:pb-6">
          <Outlet />
        </main>
        <FuenteDatos />

        {/* Barra inferior (celular y tablet) */}
        <nav className="fixed inset-x-0 bottom-0 z-20 grid border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" style={{ gridTemplateColumns: `repeat(${enlaces.length}, 1fr)` }}>
          {enlaces.map(({ a, texto, icono: Icono }) => (
            <NavLink
              key={a}
              to={a}
              end={a === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${isActive ? 'text-marca-600' : 'text-slate-500'}`
              }
            >
              <Icono className="size-5" />
              {texto}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
