// Estructura de la app logueada: barra lateral en pantallas grandes y, en el celular,
// barra inferior con lo principal y un botón "Más" con el resto (mobile-first).
// Los admins tienen todo lo del usuario y, además, la sección Administración.
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import {
  Apple,
  ClipboardList,
  CalendarRange,
  CircleUserRound,
  Ellipsis,
  FlaskConical,
  History,
  House,
  LogOut,
  Users,
  UtensilsCrossed,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useSesion } from '../auth/SesionContext';
import { FuenteDatos } from '../components/FuenteDatos';

interface Enlace {
  a: string;
  texto: string;
  icono: LucideIcon;
}

/** Lo que tiene cualquier usuario (los admins también). Alimentos va siempre debajo de Inicio. */
const MENU_USUARIO: Enlace[] = [
  { a: '/', texto: 'Inicio', icono: House },
  { a: '/alimentos', texto: 'Alimentos', icono: Apple },
  { a: '/comidas', texto: 'Comidas', icono: UtensilsCrossed },
  { a: '/dietas', texto: 'Dietas', icono: ClipboardList },
  { a: '/calendario', texto: 'Calendario', icono: CalendarRange },
  { a: '/historial', texto: 'Historial', icono: History },
  { a: '/perfil', texto: 'Perfil', icono: CircleUserRound },
];

/** Solo para admins. Los alimentos se editan desde la misma pantalla de Alimentos. */
const MENU_ADMIN: Enlace[] = [
  { a: '/admin/nutrientes', texto: 'Nutrientes', icono: FlaskConical },
  { a: '/admin/usuarios', texto: 'Usuarios', icono: Users },
];

/** Los que van siempre a la vista en la barra inferior del celular. El resto queda en "Más". */
const EN_BARRA_INFERIOR = ['/', '/alimentos', '/comidas', '/dietas'];

/** Medidas del logo: el moai y el nombre. */
const TAMANIO_LOGO = {
  normal: { imagen: 'size-12', texto: 'text-2xl' },
  grande: { imagen: 'size-16 sm:size-20', texto: 'text-3xl sm:text-4xl' },
};

/**
 * El moai con el nombre. "compacto": en pantallas chicas muestra solo el moai, para dejar lugar a los botones.
 * "claro": para usarlo sobre un fondo oscuro.
 */
export function Logo({ claro = false, compacto = false, tamanio = 'normal' }: { claro?: boolean; compacto?: boolean; tamanio?: keyof typeof TAMANIO_LOGO }) {
  const medidas = TAMANIO_LOGO[tamanio];
  return (
    <div className="flex items-center gap-3">
      <img src="/moai.png" alt="" className={`${medidas.imagen} shrink-0 drop-shadow-sm`} />
      <span className={`${medidas.texto} leading-none font-black tracking-tight whitespace-nowrap uppercase italic ${compacto ? 'hidden sm:inline' : ''}`}>
        <span className={claro ? 'text-white' : 'text-slate-900'}>Bizz</span>{' '}
        <span className={`bg-gradient-to-r bg-clip-text text-transparent ${claro ? 'from-marca-200 to-white' : 'from-marca-500 to-teal-700'}`}>Fitness</span>
      </span>
    </div>
  );
}

const claseEnlaceLateral = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
    isActive ? 'bg-marca-50 text-marca-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;

function ListaEnlaces({ enlaces }: { enlaces: Enlace[] }) {
  return (
    <>
      {enlaces.map(({ a, texto, icono: Icono }) => (
        <NavLink key={a} to={a} end={a === '/'} className={claseEnlaceLateral}>
          <Icono className="size-5" />
          {texto}
        </NavLink>
      ))}
    </>
  );
}

export function AppLayout() {
  const { usuario, cerrarSesion } = useSesion();
  const [masAbierto, setMasAbierto] = useState(false);
  const { pathname } = useLocation();

  // Al cambiar de pantalla se cierra el menú "Más".
  useEffect(() => setMasAbierto(false), [pathname]);

  if (!usuario) return null;
  const enBarra = MENU_USUARIO.filter((e) => EN_BARRA_INFERIOR.includes(e.a));
  const enMas = MENU_USUARIO.filter((e) => !EN_BARRA_INFERIOR.includes(e.a));
  const masActivo = [...enMas, ...(usuario.esAdmin ? MENU_ADMIN : [])].some((e) => pathname.startsWith(e.a));

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      {/* Barra lateral (desde LG) */}
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r-[6px] border-gris bg-white px-4 py-6 lg:flex">
        <NavLink to="/" className="px-1" aria-label="Ir al inicio">
          <Logo />
        </NavLink>
        <nav aria-label="Menú principal" className="mt-8 flex flex-1 flex-col gap-1">
          <ListaEnlaces enlaces={MENU_USUARIO} />
          {usuario.esAdmin && (
            <>
              <p className="mt-6 mb-1 px-3 text-xs font-semibold tracking-wide text-slate-400 uppercase">Administración</p>
              <ListaEnlaces enlaces={MENU_ADMIN} />
            </>
          )}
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
        <header className="sticky top-0 z-20 flex items-center justify-between border-b-4 border-gris bg-white/90 px-4 py-2.5 backdrop-blur lg:hidden">
          <NavLink to="/" aria-label="Ir al inicio">
            <Logo />
          </NavLink>
          <button type="button" onClick={cerrarSesion} aria-label="Cerrar sesión" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100">
            <LogOut className="size-5" />
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-6 sm:px-6 lg:px-10 lg:pt-10 lg:pb-6">
          <Outlet />
        </main>
        <FuenteDatos />

        {/* Menú "Más" (celular y tablet) */}
        {masAbierto && (
          <div className="fixed inset-0 z-30 lg:hidden" role="dialog" aria-modal="true" aria-label="Más secciones">
            <button type="button" aria-label="Cerrar" className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setMasAbierto(false)} />
            <div className="aparecer absolute inset-x-3 bottom-20 rounded-tarjeta bg-white p-3 shadow-2xl">
              <div className="mb-1 flex items-center justify-between px-3 py-1">
                <p className="text-sm font-medium text-slate-500">Más</p>
                <button type="button" onClick={() => setMasAbierto(false)} aria-label="Cerrar" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                  <X className="size-4" />
                </button>
              </div>
              <nav className="flex flex-col gap-1">
                <ListaEnlaces enlaces={enMas} />
                {usuario.esAdmin && (
                  <>
                    <p className="mt-3 mb-1 px-3 text-xs font-semibold tracking-wide text-slate-400 uppercase">Administración</p>
                    <ListaEnlaces enlaces={MENU_ADMIN} />
                  </>
                )}
              </nav>
            </div>
          </div>
        )}

        {/* Barra inferior (celular y tablet) */}
        <nav
          aria-label="Menú del celular"
          className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        >
          {enBarra.map(({ a, texto, icono: Icono }) => (
            <NavLink
              key={a}
              to={a}
              end={a === '/'}
              className={({ isActive }) => `flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${isActive ? 'text-marca-600' : 'text-slate-500'}`}
            >
              <Icono className="size-5" />
              {texto}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setMasAbierto((v) => !v)}
            aria-expanded={masAbierto}
            className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${masActivo || masAbierto ? 'text-marca-600' : 'text-slate-500'}`}
          >
            <Ellipsis className="size-5" />
            Más
          </button>
        </nav>
      </div>
    </div>
  );
}
