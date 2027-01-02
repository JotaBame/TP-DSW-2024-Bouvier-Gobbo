// Inicio con sesión: el resumen de la dieta que sigue, las calorías de hoy contra las que
// necesita, la próxima comida (se puede marcar desde acá) y los accesos rápidos.
// Sin dieta, invita a armar una.
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { CalendarCheck, CalendarPlus, Check, Clock, Flag, TriangleAlert, UtensilsCrossed } from 'lucide-react';
import { dietasServicio, seguimientoServicio } from '../../api/servicios';
import { useSesion } from '../../auth/SesionContext';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { AccesosRapidos } from '../../components/AccesosRapidos';
import { AvisosDelNavegador } from '../../components/AvisosDelNavegador';
import { useAvisos } from '../../components/ui/Avisos';
import { AnilloProgreso } from '../../components/ui/AnilloProgreso';
import { Boton, BotonEnlace } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { diasEntre, formatearFecha, formatearKcal, hoyLocal, NOMBRE_DIA, sumarDias, textoTiempoConDieta, porHorarioYCalorias } from '../../lib/formato';
import { macrosDe, macrosDiarios } from '../../lib/macros';
import { pedirPermiso, permisoNotificaciones, programarAvisos } from '../../lib/notificaciones';
import { MacrosDelDia } from '../../components/MacrosDelDia';
import type { ComidaDelDia } from '../../models';

/** Cada cuánto se revisa cuál es la próxima comida (la hora avanza aunque nadie toque nada). */
const REVISAR_HORA_MS = 60 * 1000;

/** "HH:MM" de ahora, para compararlo con el horario de cada comida. */
const horaActual = (fecha = new Date()) => `${String(fecha.getHours()).padStart(2, '0')}:${String(fecha.getMinutes()).padStart(2, '0')}`;

/** Saludo según la hora. */
function saludo(fecha = new Date()): string {
  const h = fecha.getHours();
  if (h < 12) return 'Buen día';
  if (h < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

export function InicioPage() {
  const { usuario } = useSesion();
  const avisar = useAvisos();
  const fecha = hoyLocal();
  const dia = useCarga(() => seguimientoServicio.delDia(fecha), [fecha]);
  const dieta = useCarga(() => dietasServicio.seguida(), []);
  const [permiso, setPermiso] = useState(permisoNotificaciones());
  const [marcando, setMarcando] = useState<number | null>(null);
  const [ahora, setAhora] = useState(horaActual());

  useEffect(() => {
    const id = window.setInterval(() => setAhora(horaActual()), REVISAR_HORA_MS);
    return () => window.clearInterval(id);
  }, []);

  // Cada vez que cambian las comidas se reprograman los avisos (y se cancelan los viejos).
  useEffect(() => {
    if (!dia.datos) return;
    return programarAvisos(dia.datos.comidas, () => window.scrollTo({ top: 0 }));
  }, [dia.datos, permiso]);

  async function cambiarConsumida(comida: ComidaDelDia) {
    setMarcando(comida.seguimientoId);
    try {
      await seguimientoServicio.marcar(comida.seguimientoId, comida.estado !== 'cumplido');
      dia.setDatos(await seguimientoServicio.delDia(fecha));
    } catch (e) {
      avisar('error', mensajeDeError(e));
    } finally {
      setMarcando(null);
    }
  }

  if ((dia.cargando && !dia.datos) || (dieta.cargando && !dieta.datos && !dieta.error)) return <Cargando />;
  if (dia.error) return <MensajeError mensaje={dia.error} onReintentar={dia.recargar} />;
  if (dieta.error) return <MensajeError mensaje={dieta.error} onReintentar={dieta.recargar} />;
  const hoy = dia.datos!;
  const seguida = dieta.datos;

  const encabezado = (
    <EncabezadoPagina
      titulo={`${saludo()}, ${usuario?.nombres ?? ''}`}
      descripcion={`${NOMBRE_DIA[hoy.diaSemana]}, ${formatearFecha(hoy.fecha)}`}
    />
  );

  if (!seguida) {
    return (
      <>
        {encabezado}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]">
          <EstadoVacio
            icono={<CalendarPlus className="size-6" />}
            titulo="Todavía no seguís ninguna dieta"
            accion={
              <div className="flex flex-wrap justify-center gap-3">
                <BotonEnlace to="/dietas/nueva" icono={<CalendarPlus className="size-4" />}>
                  Armar una dieta
                </BotonEnlace>
                <BotonEnlace to="/dietas" variante="secundario">
                  Ver mis dietas
                </BotonEnlace>
              </div>
            }
          />
          <AccesosRapidos conSesion />
        </div>
      </>
    );
  }

  const diasConLaDieta = diasEntre(seguida.fechaCreacion, hoy.fecha);
  const diaDeLaDieta = diasConLaDieta + 1;
  const terminada = seguida.duracionEnDias !== null && diaDeLaDieta > seguida.duracionEnDias;
  const kcalDiarias = hoy.kcalDiarias ?? seguida.kcalDiarias;
  // Si dos comidas caen a la misma hora, primero la de más calorías.
  const comidasDeHoy = porHorarioYCalorias(hoy.comidas, (c) => c.calorias);
  // Las pendientes del primer horario que todavía no pasó (puede haber más de una a esa hora).
  // Si no queda ninguna, no se muestra nada hasta mañana.
  const horaProxima = comidasDeHoy.find((c) => c.estado === 'pendiente' && c.horario >= ahora)?.horario;
  const proximas = comidasDeHoy.filter((c) => c.estado === 'pendiente' && c.horario === horaProxima);
  const porcentaje = kcalDiarias > 0 ? Math.round((hoy.caloriasConsumidas / kcalDiarias) * 100) : 0;
  // Proteínas, carbohidratos y grasas de lo comido hoy, contra lo que hace falta (lo calcula el backend con el último peso).
  const macrosObjetivo = hoy.macrosDiarios ?? (kcalDiarias > 0 && usuario?.peso ? macrosDiarios(kcalDiarias, usuario.peso) : null);

  return (
    <>
      {encabezado}

      {terminada && (
        <div role="status" className="mb-6 flex items-start gap-3 rounded-tarjeta bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          <Flag className="mt-0.5 size-4 shrink-0" />
          <p>
            Tu dieta de {seguida.duracionEnDias} días terminó el {formatearFecha(sumarDias(seguida.fechaCreacion, seguida.duracionEnDias! - 1))}. Podés seguir con
            ella, cambiarle la duración o elegir otra desde <Link to="/dietas" className="font-medium underline">Dietas</Link>.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-6">
          <Tarjeta className="grid gap-6 p-6 sm:grid-cols-[auto_1fr] sm:items-center">
            <div className="flex flex-col items-center gap-4">
              <AnilloProgreso porcentaje={porcentaje} titulo={formatearKcal(hoy.caloriasConsumidas)} subtitulo={`de ${formatearKcal(kcalDiarias)}`} />
              {macrosObjetivo && <MacrosDelDia objetivo={macrosObjetivo} actual={macrosDe(hoy.nutrientesConsumidos)} className="w-full min-w-52" />}
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-slate-500">Dieta actual</p>
                <p className="text-xl font-semibold text-slate-900">{seguida.objetivoDieta}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {textoTiempoConDieta(diasConLaDieta)} con esta dieta
                  {seguida.duracionEnDias !== null && !terminada && ` · día ${diaDeLaDieta} de ${seguida.duracionEnDias}`}
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs text-slate-500">Comidas de hoy</dt>
                  <dd className="text-lg font-semibold text-slate-900">
                    {hoy.comidasConsumidas} de {hoy.comidasDelDia}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs text-slate-500">Calorías de hoy</dt>
                  <dd className="text-lg font-semibold text-slate-900">{formatearKcal(hoy.caloriasDelDia)}</dd>
                </div>
              </dl>
              <AvisosDelNavegador permiso={permiso} onActivar={async () => setPermiso(await pedirPermiso())} />
            </div>
          </Tarjeta>

          <section aria-label="Próxima comida">
            <h2 className="mb-3 flex items-center gap-2 font-medium text-slate-900">
              <Clock className="size-4" /> Próxima comida
            </h2>
            {proximas.length > 0 ? (
              <Tarjeta className="divide-y divide-slate-100">
                {proximas.map((proxima) => (
                  <div key={proxima.seguimientoId} className="flex flex-wrap items-center gap-4 p-5">
                    <p className="w-16 text-2xl font-semibold tabular-nums text-marca-700">{proxima.horario}</p>
                    <div className="min-w-0 flex-1">
                      <Link to={`/comidas/${proxima.comidaId}`} className="font-medium text-slate-900 hover:text-marca-700">
                        {proxima.nombre}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                        {formatearKcal(proxima.calorias)}
                        {proxima.tieneAlimentosDadosDeBaja && <AvisoDadoDeBaja comidaId={proxima.comidaId} />}
                      </div>
                    </div>
                    <Boton icono={<Check className="size-4" />} cargando={marcando === proxima.seguimientoId} onClick={() => cambiarConsumida(proxima)}>
                      Ya la comí
                    </Boton>
                  </div>
                ))}
              </Tarjeta>
            ) : (
              <Tarjeta className="flex items-center gap-3 p-5 text-sm text-slate-500">
                <CalendarCheck className="size-5 text-marca-600" />
                {hoy.comidasDelDia === 0 ? 'Hoy no hay comidas.' : 'Cumpliste con todas tus comidas.'}
              </Tarjeta>
            )}
          </section>

          {hoy.comidas.length > 0 && (
            <section aria-label="Comidas de hoy">
              <h2 className="mb-3 flex items-center gap-2 font-medium text-slate-900">
                <UtensilsCrossed className="size-4" /> Comidas de hoy
              </h2>
              <Tarjeta className="divide-y divide-slate-100">
                {comidasDeHoy.map((c) => {
                  const cumplida = c.estado === 'cumplido';
                  return (
                    <div key={c.seguimientoId} className={`flex items-center gap-4 px-5 py-3 ${cumplida ? 'bg-marca-50/40' : ''}`}>
                      <p className="w-12 shrink-0 font-medium tabular-nums text-slate-900">{c.horario}</p>
                      <div className="min-w-0 flex-1">
                        <p className={`truncate ${cumplida ? 'text-slate-500 line-through' : 'text-slate-900'}`}>{c.nombre}</p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          {formatearKcal(c.calorias)}
                          {c.tieneAlimentosDadosDeBaja && <AvisoDadoDeBaja comidaId={c.comidaId} />}
                        </div>
                      </div>
                      <Boton
                        variante={cumplida ? 'secundario' : 'fantasma'}
                        tamanio="sm"
                        icono={<Check className="size-4" />}
                        cargando={marcando === c.seguimientoId}
                        onClick={() => cambiarConsumida(c)}
                        aria-pressed={cumplida}
                        aria-label={cumplida ? `Desmarcar ${c.nombre}` : `Marcar ${c.nombre} como comida`}
                      >
                        {cumplida ? 'Comida' : 'Marcar'}
                      </Boton>
                    </div>
                  );
                })}
              </Tarjeta>
            </section>
          )}
        </div>

        <aside className="space-y-3">
          <AccesosRapidos conSesion />
        </aside>
      </div>
    </>
  );
}

function AvisoDadoDeBaja({ comidaId }: { comidaId: number }) {
  return (
    <Link to={`/comidas/${comidaId}`}>
      <Insignia tono="ambar">
        <TriangleAlert className="mr-1 size-3" /> Tiene un alimento que ya no está
      </Insignia>
    </Link>
  );
}
