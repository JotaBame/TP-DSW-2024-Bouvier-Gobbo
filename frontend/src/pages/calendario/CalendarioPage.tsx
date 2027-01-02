// Caso de uso "Usuario consulta dieta semanal": la semana de la dieta que sigue, día por día,
// con las calorías de cada día comparadas con las que necesita. Hoy queda marcado.
import { Link } from 'react-router';
import { CalendarPlus, CalendarRange, Pencil, TriangleAlert } from 'lucide-react';
import { dietasServicio } from '../../api/servicios';
import { useCarga } from '../../hooks/useCarga';
import { BotonEnlace } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { EncabezadoPagina, EstadoVacio, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { diaDeHoy, formatearKcal, NOMBRE_DIA, porHorarioYCalorias } from '../../lib/formato';

export function CalendarioPage() {
  const { datos: dieta, error, cargando, recargar } = useCarga(() => dietasServicio.seguida(), []);
  const hoy = diaDeHoy();

  if (cargando && dieta === null && !error) return <Cargando />;
  if (error) return <MensajeError mensaje={error} onReintentar={recargar} />;

  if (!dieta) {
    return (
      <>
        <EncabezadoPagina titulo="Calendario semanal" />
        <EstadoVacio
          icono={<CalendarRange className="size-6" />}
          titulo="Todavía no seguís ninguna dieta"
          texto="Cuando sigas una, acá vas a ver qué comés cada día de la semana."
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
      </>
    );
  }

  return (
    <>
      <EncabezadoPagina
        titulo="Calendario semanal"
        descripcion={`${dieta.objetivoDieta} · necesitás ${formatearKcal(dieta.kcalDiarias)} por día`}
        acciones={
          <BotonEnlace to={`/dietas/${dieta.id}`} variante="secundario" icono={<Pencil className="size-4" />}>
            Editar la semana
          </BotonEnlace>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
        {dieta.semana.map((d) => {
          const esHoy = d.diaSemana === hoy;
          return (
            <Tarjeta key={d.diaSemana} className={`flex flex-col p-3 ${esHoy ? 'ring-2 ring-marca-500' : ''}`}>
              <div className="mb-1 flex items-baseline justify-between gap-1">
                <h2 className={`font-medium ${esHoy ? 'text-marca-700' : 'text-slate-900'}`}>
                  {NOMBRE_DIA[d.diaSemana]}
                  {esHoy && <span className="ml-1 text-xs font-normal">(hoy)</span>}
                </h2>
              </div>
              <p className={`mb-2 text-xs tabular-nums ${d.fueraDeMargen ? 'font-medium text-amber-700' : 'text-slate-500'}`}>
                {formatearKcal(d.calorias)}
                {d.comidas.length > 0 && ` (${d.diferencia > 0 ? '+' : ''}${d.porcentajeDiferencia}%)`}
              </p>
              {d.fueraDeMargen && d.comidas.length > 0 && (
                <p className="mb-2 flex items-start gap-1 text-xs text-amber-700">
                  <TriangleAlert className="mt-0.5 size-3 shrink-0" />
                  {d.diferencia < 0 ? 'Le faltan' : 'Se pasa por'} {formatearKcal(Math.abs(d.diferencia))}
                </p>
              )}
              <ul className="space-y-2">
                {porHorarioYCalorias(d.comidas, (c) => c.calorias).map((c) => (
                  <li key={c.id} className="rounded-lg bg-slate-50 p-2">
                    <p className="text-xs font-medium tabular-nums text-slate-500">{c.horario}</p>
                    <p className="text-sm leading-tight font-medium text-slate-800">
                      <Link to={`/comidas/${c.comidaId}`} className="hover:text-marca-700 hover:underline">
                        {c.nombre}
                      </Link>
                      {c.tieneAlimentosDadosDeBaja && <TriangleAlert className="ml-1 inline size-3.5 text-amber-600" aria-label="Tiene un alimento que ya no está" />}
                    </p>
                    <p className="text-xs text-slate-500">{formatearKcal(c.calorias)}</p>
                  </li>
                ))}
                {d.comidas.length === 0 && <li className="py-3 text-center text-xs text-slate-400">Sin comidas</li>}
              </ul>
            </Tarjeta>
          );
        })}
      </div>
    </>
  );
}
