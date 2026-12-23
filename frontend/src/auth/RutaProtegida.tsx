// Deja pasar solo a usuarios logueados y, si se indica, con uno de los roles pedidos.
import { Navigate, Outlet, useLocation } from 'react-router';
import { useSesion } from './SesionContext';
import { PantallaCargando } from '../components/ui/Cargando';
import type { Rol } from '../models';

export function RutaProtegida({ roles }: { roles?: Rol[] }) {
  const { usuario, cargando } = useSesion();
  const ubicacion = useLocation();

  if (cargando) return <PantallaCargando />;
  if (!usuario) return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />;
  if (roles && !roles.includes(usuario.rol)) return <Navigate to="/" replace />;
  return <Outlet />;
}
