// Inicio sin sesión: invita a crear una cuenta o a iniciar sesión y muestra los pasos para empezar.
import { CalendarPlus, LogIn, ListChecks, UserPlus, type LucideIcon } from 'lucide-react';
import { BotonEnlace } from '../../components/ui/Boton';
import { Tarjeta } from '../../components/ui/Tarjeta';
import { AccesosRapidos } from './AccesosRapidos';

interface Paso {
  titulo: string;
  texto: string;
  icono: LucideIcon;
}

/** Los pasos para empezar. Cambiá los textos acá. */
const PASOS: Paso[] = [
  { titulo: 'Creá tu cuenta', texto: 'Con tus datos físicos y tu nivel de actividad.', icono: UserPlus },
  { titulo: 'Armá tu dieta', texto: 'Juntá alimentos en comidas y repartilas en los días de la semana.', icono: CalendarPlus },
  { titulo: 'Seguí tu día', texto: 'Mirá tus calorías, la próxima comida y marcá lo que vas comiendo.', icono: ListChecks },
];

export function InicioInvitado() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <div className="min-w-0 space-y-6">
        <Tarjeta className="relative overflow-hidden bg-gradient-to-br from-marca-600 via-marca-700 to-teal-900 p-8 text-white ring-0 sm:p-10">
          <div className="absolute -top-20 -right-20 size-72 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
          <div className="relative flex flex-col gap-8 sm:flex-row sm:items-center">
            <img src="/moai.png" alt="" className="size-28 shrink-0 rounded-3xl shadow-lg ring-4 ring-white/20 sm:size-36" />
            <div>
              <h1 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">Armá tus comidas, planificá tu semana y seguí lo que comés cada día.</h1>
              <p className="mt-3 max-w-xl text-marca-100">Bizz Fitness calcula las calorías por vos y te avisa cuando llega la hora de cada comida.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <BotonEnlace to="/registro" variante="secundario" icono={<UserPlus className="size-4" />}>
                  Crear cuenta
                </BotonEnlace>
                <BotonEnlace to="/login" variante="sobreColor" icono={<LogIn className="size-4" />}>
                  Iniciar sesión
                </BotonEnlace>
              </div>
            </div>
          </div>
        </Tarjeta>

        <section aria-labelledby="como-empezar">
          <h2 id="como-empezar" className="mb-3 font-medium text-slate-900">
            Cómo empezar
          </h2>
          <ol className="grid gap-3 md:grid-cols-3">
            {PASOS.map(({ titulo, texto, icono: Icono }, i) => (
              <li key={titulo}>
                <Tarjeta className="h-full p-5">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-xl bg-marca-50 text-marca-600">
                      <Icono className="size-5" />
                    </span>
                    <span className="text-sm font-medium text-slate-400">Paso {i + 1}</span>
                  </div>
                  <h3 className="mt-4 font-medium text-slate-900">{titulo}</h3>
                  <p className="mt-1 text-sm text-slate-500">{texto}</p>
                </Tarjeta>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <aside className="lg:sticky lg:top-6 lg:self-start">
        <h2 className="mb-3 text-sm font-medium text-slate-500">Ir a</h2>
        <AccesosRapidos conSesion={false} />
      </aside>
    </div>
  );
}
