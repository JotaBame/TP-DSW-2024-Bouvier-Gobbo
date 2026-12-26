// Botón o texto para los avisos del navegador a la hora de cada comida.
import { Bell, BellOff } from 'lucide-react';
import { Boton } from './ui/Boton';
import { notificacionesDisponibles, permisoNotificaciones } from '../lib/notificaciones';

export function AvisosDelNavegador({ permiso, onActivar }: { permiso: ReturnType<typeof permisoNotificaciones>; onActivar: () => void }) {
  if (!notificacionesDisponibles() || permiso === 'no-disponible') {
    return <p className="text-center text-xs text-slate-400">Este navegador no permite avisos.</p>;
  }
  if (permiso === 'granted') {
    return (
      <p className="flex items-center gap-2 text-sm text-marca-700">
        <Bell className="size-4 shrink-0" /> Te aviso a la hora de cada comida mientras la app esté abierta.
      </p>
    );
  }
  if (permiso === 'denied') {
    return (
      <p className="flex items-center gap-2 text-sm text-slate-500">
        <BellOff className="size-4 shrink-0" /> Bloqueaste los avisos. Se activan desde la configuración del navegador.
      </p>
    );
  }
  return (
    <Boton variante="secundario" icono={<Bell className="size-4" />} onClick={onActivar} className="w-full">
      Activar avisos de comidas
    </Boton>
  );
}
