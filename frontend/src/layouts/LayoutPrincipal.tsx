// Elige la estructura según haya sesión o no: con sesión, la de la app (menú lateral);
// sin sesión, la pública. Así el inicio y Alimentos se pueden ver sin cuenta.
import { useSesion } from '../auth/SesionContext';
import { PantallaCargando } from '../components/ui/Cargando';
import { AppLayout } from './AppLayout';
import { LayoutPublico } from './LayoutPublico';

export function LayoutPrincipal() {
  const { usuario, cargando } = useSesion();
  if (cargando) return <PantallaCargando />;
  return usuario ? <AppLayout /> : <LayoutPublico />;
}
