// Deja pasar solo a usuarios logueados y, con soloAdmin, solo a los admins.
import { Navigate, Outlet, useLocation } from 'react-router';
import { useSesion } from './SesionContext';
import { PantallaCargando } from '../components/ui/Cargando';

export function RutaProtegida({ soloAdmin = false }: { soloAdmin?: boolean }) {
  const { usuario, cargando } = useSesion();
  const ubicacion = useLocation();

  if (cargando) return <PantallaCargando />;
  if (!usuario) return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />;
  if (soloAdmin && !usuario.esAdmin) return <Navigate to="/" replace />;
  return <Outlet />;
}
