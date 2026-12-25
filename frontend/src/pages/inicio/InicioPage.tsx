// Inicio del usuario logueado (reemplaza a "Hoy"). Caso de uso "Usuario realiza seguimiento":
// resumen de la dieta que sigue, calorías y progreso del día, próxima comida, comidas de hoy
// para marcar, avisos del navegador y los accesos rápidos al costado.
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Bell, BellOff, CalendarDays, CalendarPlus, Check, Clock, PartyPopper, TriangleAlert } from 'lucide-react';
import { seguimientoServicio } from '../../api/servicios';
import { useSesion } from '../../auth/SesionContext';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { useAvisos } from '../../components/ui/Avisos';
import { AnilloProgreso } from '../../components/ui/AnilloProgreso';
import { Boton, BotonEnlace } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { formatearFecha, formatearKcal, hoyLocal, NOMBRE_DIA } from '../../lib/formato';
import { notificacionesDisponibles, pedirPermiso, permisoNotificaciones, programarAvisos } from '../../lib/notificaciones';
import { proximaComida, textoFaltante } from '../../lib/proximaComida';
import type { ComidaDelDia } from '../../models';
import { AccesosRapidos } from './AccesosRapidos';

/** Cada cuánto se recalcula la próxima comida (y cuánto falta), en milisegundos. */
const INTERVALO_RELOJ_MS = 60_000;

/** Hora actual que se actualiza sola, para que la próxima comida cambie cuando pasa su horario. */
function useAhora(): Date {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const reloj = window.setInterval(() => setAhora(new Date()), INTERVALO_RELOJ_MS);
    return () => window.clearInterval(reloj);
  }, []);
  return ahora;
}

export function InicioPage() {
  const { usuario } = useSesion();
  const fecha = hoyLocal();
  const ahora = useAhora();
  const avisar = useAvisos();
  const { datos, error, cargando, recargar, setDatos } = useCarga(() => seguimientoServicio.delDia(fecha), [fecha]);
  const [permiso, setPermiso] = useState(permisoNotificaciones());
  const [marcando, setMarcando] = useState<number | null>(null);

  // Cada vez que cambian las comidas se reprograman los avisos (y se cancelan los viejos).
  useEffect(() => {
    if (!datos) return;
    return programarAvisos(datos.comidas, () => window.scrollTo({ top: 0 }));
  }, [datos, permiso]);

  async function activarAvisos() {
    setPermiso(await pedirPermiso());
  }

  async function cambiarConsumida(comida: ComidaDelDia) {
    setMarcando(comida.comidaDietaId);
    try {
      await seguimientoServicio.marcar(comida.comidaDietaId, !comida.consumida);
      setDatos(await seguimientoServicio.delDia(fecha));
    } catch (e) {
      avisar('error', mensajeDeError(e));
    } finally {
      setMarcando(null);
    }
  }

  if (cargando && !datos) return <Cargando />;
  if (error) return <MensajeError mensaje={error} onReintentar={recargar} />;
  if (!datos) return null;

  const proxima = proximaComida(datos.comidas, ahora);

  return (
    <>
      <EncabezadoPagina
        titulo={usuario ? `Hola, ${usuario.nombres}` : 'Inicio'}
        descripcion={`Hoy es ${NOMBRE_DIA[datos.diaSemana].toLowerCase()}, ${formatearFecha(datos.fecha)}.`}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div className="min-w-0 space-y-6">
          {!datos.dieta ? (
            <EstadoVacio
              icono={<CalendarDays className="size-6" />}
              titulo="Todavía no seguís ninguna dieta"
              texto="Armá una dieta con tus comidas y elegila para ver acá tu día: calorías, progreso y la próxima comida."
              accion={
                <div className="flex flex-wrap justify-center gap-2">
                  <BotonEnlace to="/dietas/nueva" icono={<CalendarPlus className="size-4" />}>
                    Armar una dieta
                  </BotonEnlace>
                  <BotonEnlace to="/dietas" variante="secundario">
                    Ver mis dietas
                  </BotonEnlace>
                </div>
              }
            />
          ) : (
            <>
              <div className="grid gap-6 md:grid-cols-2">
                <ResumenDelDia
                  caloriasConsumidas={datos.caloriasConsumidas}
                  caloriasDiarias={datos.caloriasDiarias}
                  porcentajeDeCalorias={datos.porcentajeDeCalorias}
                  comidasConsumidas={datos.comidasConsumidas}
                  comidasDelDia={datos.comidasDelDia}
                  porcentajeDeComidas={datos.porcentajeDeComidas}
                  objetivoDieta={datos.dieta.objetivoDieta}
                  permiso={permiso}
                  onActivarAvisos={activarAvisos}
                />
                <ProximaComida
                  comida={proxima}
                  hayComidasHoy={datos.comidas.length > 0}
                  ahora={ahora}
                  marcando={proxima !== null && marcando === proxima.comidaDietaId}
                  onMarcar={cambiarConsumida}
                />
              </div>

              <section aria-label="Comidas de hoy" className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-medium text-slate-900">Comidas de hoy</h2>
                  <Link to="/calendario" className="text-sm font-medium text-marca-700 hover:text-marca-800">
                    Ver la semana
                  </Link>
                </div>
                {datos.comidas.length === 0 && (
                  <EstadoVacio icono={<Clock className="size-6" />} titulo="Hoy no hay comidas en tu dieta" texto="Podés agregarlas desde Mis dietas." />
                )}
                {datos.comidas.map((c) => (
                  <FilaComida key={c.comidaDietaId} comida={c} marcando={marcando === c.comidaDietaId} onMarcar={cambiarConsumida} />
                ))}
              </section>
            </>
          )}
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <h2 className="mb-3 text-sm font-medium text-slate-500">Ir a</h2>
          <AccesosRapidos conSesion />
        </aside>
      </div>
    </>
  );
}

interface PropsResumen {
  caloriasConsumidas: number;
  caloriasDiarias: number;
  porcentajeDeCalorias: number;
  comidasConsumidas: number;
  comidasDelDia: number;
  porcentajeDeComidas: number;
  objetivoDieta: string;
  permiso: ReturnType<typeof permisoNotificaciones>;
  onActivarAvisos: () => void;
}

/** Calorías del día (anillo), cuántas comidas lleva y la dieta que sigue. */
function ResumenDelDia(p: PropsResumen) {
  return (
    <Tarjeta className="flex flex-col items-center gap-5 p-6">
      <AnilloProgreso porcentaje={p.porcentajeDeCalorias} titulo={formatearKcal(p.caloriasConsumidas)} subtitulo={`de ${formatearKcal(p.caloriasDiarias)}`} />
      <dl className="grid w-full grid-cols-2 gap-3 text-center">
        <div className="rounded-xl bg-slate-50 p-3">
          <dt className="text-xs text-slate-500">Comidas</dt>
          <dd className="text-lg font-semibold text-slate-900">
            {p.comidasConsumidas} de {p.comidasDelDia}
          </dd>
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <dt className="text-xs text-slate-500">Del día</dt>
          <dd className="text-lg font-semibold text-slate-900">{p.porcentajeDeComidas}%</dd>
        </div>
      </dl>
      <p className="text-center text-sm text-slate-500">
        Dieta:{' '}
        <Link to="/dietas" className="font-medium text-slate-700 hover:text-marca-700">
          {p.objetivoDieta}
        </Link>
      </p>
      <AvisosDelNavegador permiso={p.permiso} onActivar={p.onActivarAvisos} />
    </Tarjeta>
  );
}

interface PropsProxima {
  comida: ComidaDelDia | null;
  hayComidasHoy: boolean;
  ahora: Date;
  marcando: boolean;
  onMarcar: (c: ComidaDelDia) => void;
}

/** La próxima comida sin marcar de hoy. Si ya no queda ninguna, lo dice. */
function ProximaComida({ comida, hayComidasHoy, ahora, marcando, onMarcar }: PropsProxima) {
  if (!comida) {
    return (
      <Tarjeta className="flex flex-col items-center justify-center gap-3 p-6 text-center">
        <div className="grid size-12 place-items-center rounded-2xl bg-marca-50 text-marca-600">
          {hayComidasHoy ? <PartyPopper className="size-6" /> : <Clock className="size-6" />}
        </div>
        <h2 className="font-medium text-slate-900">{hayComidasHoy ? 'No te quedan comidas por hoy' : 'Hoy no tenés comidas'}</h2>
        <p className="max-w-xs text-sm text-slate-500">
          {hayComidasHoy ? 'Mañana vas a ver acá la primera comida del día.' : 'Tu dieta no tiene comidas para este día de la semana.'}
        </p>
      </Tarjeta>
    );
  }
  return (
    <Tarjeta className="flex flex-col gap-4 bg-gradient-to-br from-marca-600 to-marca-800 p-6 text-white ring-0">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-marca-100">Próxima comida</h2>
        <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium">{textoFaltante(comida.horario, ahora)}</span>
      </div>
      <div>
        <p className="text-4xl font-semibold tabular-nums tracking-tight">{comida.horario}</p>
        <p className="mt-2 text-lg font-medium">{comida.nombre}</p>
        <p className="text-sm text-marca-100">{formatearKcal(comida.calorias)}</p>
      </div>
      {comida.tieneAlimentosDadosDeBaja && (
        <Link to={`/comidas/${comida.comidaId}`} className="flex items-center gap-1.5 text-sm text-amber-200 hover:text-amber-100">
          <TriangleAlert className="size-4" /> Tiene un alimento dado de baja: reemplazalo
        </Link>
      )}
      <Boton variante="secundario" icono={<Check className="size-4" />} cargando={marcando} onClick={() => onMarcar(comida)} className="mt-auto">
        Marcar como consumida
      </Boton>
    </Tarjeta>
  );
}

function FilaComida({ comida: c, marcando, onMarcar }: { comida: ComidaDelDia; marcando: boolean; onMarcar: (c: ComidaDelDia) => void }) {
  return (
    <Tarjeta className={`flex items-center gap-4 p-4 ${c.consumida ? 'bg-marca-50/40' : ''}`}>
      <div className="w-14 shrink-0 text-center">
        <p className="text-lg font-semibold tabular-nums text-slate-900">{c.horario}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className={`truncate font-medium ${c.consumida ? 'text-slate-500 line-through' : 'text-slate-900'}`}>{c.nombre}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <span>{formatearKcal(c.calorias)}</span>
          {c.tieneAlimentosDadosDeBaja && (
            <Link to={`/comidas/${c.comidaId}`}>
              <Insignia tono="ambar">
                <TriangleAlert className="mr-1 size-3" /> Reemplazá un alimento
              </Insignia>
            </Link>
          )}
        </div>
      </div>
      <Boton
        variante={c.consumida ? 'secundario' : 'primario'}
        tamanio="sm"
        icono={<Check className="size-4" />}
        cargando={marcando}
        onClick={() => onMarcar(c)}
        aria-pressed={c.consumida}
      >
        {c.consumida ? 'Consumida' : 'Marcar'}
      </Boton>
    </Tarjeta>
  );
}

function AvisosDelNavegador({ permiso, onActivar }: { permiso: ReturnType<typeof permisoNotificaciones>; onActivar: () => void }) {
  if (!notificacionesDisponibles() || permiso === 'no-disponible') {
    return <p className="text-center text-xs text-slate-400">Este navegador no permite avisos.</p>;
  }
  if (permiso === 'granted') {
    return (
      <p className="flex items-center gap-2 text-sm text-marca-700">
        <Bell className="size-4" /> Te aviso a la hora de cada comida mientras la app esté abierta.
      </p>
    );
  }
  if (permiso === 'denied') {
    return (
      <p className="flex items-center gap-2 text-sm text-slate-500">
        <BellOff className="size-4" /> Bloqueaste los avisos. Se activan desde la configuración del navegador.
      </p>
    );
  }
  return (
    <Boton variante="secundario" icono={<Bell className="size-4" />} onClick={onActivar} className="w-full">
      Activar avisos de comidas
    </Boton>
  );
}
