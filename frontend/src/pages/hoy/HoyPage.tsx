// Caso de uso "Usuario realiza seguimiento": las comidas de hoy en la dieta seleccionada,
// avisos del navegador a la hora de cada comida y el registro de calorías del día.
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Bell, BellOff, CalendarDays, Check, Clock, TriangleAlert } from 'lucide-react';
import { seguimientoServicio } from '../../api/servicios';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { useAvisos } from '../../components/ui/Avisos';
import { AnilloProgreso } from '../../components/ui/AnilloProgreso';
import { Boton } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { formatearFecha, formatearKcal, hoyLocal, NOMBRE_DIA } from '../../lib/formato';
import { notificacionesDisponibles, pedirPermiso, permisoNotificaciones, programarAvisos } from '../../lib/notificaciones';
import type { ComidaDelDia } from '../../models';

export function HoyPage() {
  const fecha = hoyLocal();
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

  return (
    <>
      <EncabezadoPagina titulo={`Hoy, ${NOMBRE_DIA[datos.diaSemana].toLowerCase()}`} descripcion={formatearFecha(datos.fecha)} />

      {!datos.dieta ? (
        <EstadoVacio
          icono={<CalendarDays className="size-6" />}
          titulo="Todavía no seguís ninguna dieta"
          texto="Armá una dieta y seleccionala para ver acá las comidas de cada día."
          accion={
            <Link to="/dietas">
              <Boton>Ir a mis dietas</Boton>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
          <Tarjeta className="flex flex-col items-center gap-5 p-6">
            <AnilloProgreso
              porcentaje={datos.porcentajeDeCalorias}
              titulo={formatearKcal(datos.caloriasConsumidas)}
              subtitulo={`de ${formatearKcal(datos.caloriasDiarias)}`}
            />
            <dl className="grid w-full grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-xs text-slate-500">Comidas</dt>
                <dd className="text-lg font-semibold text-slate-900">
                  {datos.comidasConsumidas} de {datos.comidasDelDia}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-xs text-slate-500">Del día</dt>
                <dd className="text-lg font-semibold text-slate-900">{datos.porcentajeDeComidas}%</dd>
              </div>
            </dl>
            <p className="text-center text-sm text-slate-500">Dieta: {datos.dieta.objetivoDieta}</p>
            <AvisosDelNavegador permiso={permiso} onActivar={activarAvisos} />
          </Tarjeta>

          <section aria-label="Comidas de hoy" className="space-y-3">
            {datos.comidas.length === 0 && (
              <EstadoVacio icono={<Clock className="size-6" />} titulo="Hoy no hay comidas en tu dieta" texto="Podés agregarlas desde Dietas." />
            )}
            {datos.comidas.map((c) => (
              <Tarjeta key={c.comidaDietaId} className={`flex items-center gap-4 p-4 ${c.consumida ? 'bg-marca-50/40' : ''}`}>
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
                  cargando={marcando === c.comidaDietaId}
                  onClick={() => cambiarConsumida(c)}
                  aria-pressed={c.consumida}
                >
                  {c.consumida ? 'Consumida' : 'Marcar'}
                </Boton>
              </Tarjeta>
            ))}
          </section>
        </div>
      )}
    </>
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
