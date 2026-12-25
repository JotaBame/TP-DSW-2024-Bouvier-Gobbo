// Calendario semanal: la semana completa de la dieta que sigue el usuario, día por día,
// con el horario y las calorías de cada comida. Para cambiarla se va a "Semana de la dieta".
import { CalendarDays, CalendarPlus, Check, Pencil, Target } from 'lucide-react';
import { dietasServicio } from '../../api/servicios';
import { useCarga } from '../../hooks/useCarga';
import { BotonEnlace } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { DIAS, diaDeHoy, formatearKcal, formatearNumero, NOMBRE_DIA } from '../../lib/formato';
import type { DiaDeDieta, DiaSemana } from '../../models';

export function CalendarioPage() {
  const { datos: dieta, error, cargando, recargar } = useCarga(() => dietasServicio.seleccionada(), []);

  if (cargando && dieta === null) return <Cargando />;
  if (error) return <MensajeError mensaje={error} onReintentar={recargar} />;

  if (!dieta) {
    return (
      <>
        <EncabezadoPagina titulo="Calendario semanal" />
        <EstadoVacio
          icono={<CalendarDays className="size-6" />}
          titulo="Todavía no seguís ninguna dieta"
          texto="Cuando elijas una dieta, acá vas a ver su semana completa."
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
      </>
    );
  }

  const hoy = diaDeHoy();
  const porDia = new Map(dieta.semana.map((d) => [d.diaSemana, d]));
  const totalSemana = dieta.semana.reduce((t, d) => t + d.calorias, 0);

  return (
    <>
      <EncabezadoPagina
        titulo="Calendario semanal"
        descripcion={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>Dieta: {dieta.objetivoDieta}</span>
            <span className="flex items-center gap-1">
              <Target className="size-4 text-slate-400" /> {formatearNumero(dieta.pesoObjetivo)} kg
            </span>
            <span>{formatearKcal(totalSemana)} en la semana</span>
          </span>
        }
        acciones={
          <BotonEnlace to={`/dietas/${dieta.id}`} variante="secundario" icono={<Pencil className="size-4" />}>
            Cambiar la semana
          </BotonEnlace>
        }
      />
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {DIAS.map((dia) => (
          <ColumnaDia key={dia} dia={dia} datos={porDia.get(dia)} esHoy={dia === hoy} />
        ))}
      </ol>
    </>
  );
}

function ColumnaDia({ dia, datos, esHoy }: { dia: DiaSemana; datos: DiaDeDieta | undefined; esHoy: boolean }) {
  const comidas = [...(datos?.comidas ?? [])].sort((a, b) => a.horario.localeCompare(b.horario));
  return (
    <li>
      <Tarjeta className={`flex h-full flex-col p-4 ${esHoy ? 'ring-2 ring-marca-500' : ''}`}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-medium text-slate-900">{NOMBRE_DIA[dia]}</h2>
          {esHoy && <Insignia tono="verde">Hoy</Insignia>}
        </div>
        {comidas.length === 0 ? (
          <p className="flex-1 rounded-xl bg-slate-50 p-3 text-center text-sm text-slate-400">Sin comidas</p>
        ) : (
          <ul className="flex-1 space-y-2">
            {comidas.map((c) => (
              <li key={c.id} className="rounded-xl bg-slate-50 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tabular-nums text-slate-500">{c.horario}</span>
                  {c.consumida && <Check className="size-3.5 text-marca-600" aria-label="Consumida" />}
                </div>
                <p className="mt-0.5 text-sm leading-snug font-medium text-slate-900">{c.nombre}</p>
                <p className="text-xs text-slate-500">{formatearKcal(c.calorias)}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 border-t border-slate-100 pt-2 text-right text-sm font-semibold text-marca-700">{formatearKcal(datos?.calorias ?? 0)}</p>
      </Tarjeta>
    </li>
  );
}
