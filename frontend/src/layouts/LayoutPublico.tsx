// Estructura de las pantallas que se ven sin sesión (el inicio y Alimentos):
// barra de arriba con el logo y los botones para entrar o crear una cuenta.
import { Link, Outlet } from 'react-router';
import { BotonEnlace } from '../components/ui/Boton';
import { FuenteDatos } from '../components/FuenteDatos';
import { Logo } from './AppLayout';

export function LayoutPublico() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b-[6px] border-gris bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
          <Link to="/" aria-label="Ir al inicio">
            <Logo compacto />
          </Link>
          <div className="flex items-center gap-2">
            <BotonEnlace to="/login" variante="fantasma" tamanio="sm">
              Iniciar sesión
            </BotonEnlace>
            <BotonEnlace to="/registro" tamanio="sm">
              Crear cuenta
            </BotonEnlace>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-6 sm:px-6 lg:px-10 lg:pt-10">
        <Outlet />
      </main>
      <FuenteDatos conBarraInferior={false} />
    </div>
  );
}
