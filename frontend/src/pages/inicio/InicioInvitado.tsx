// Inicio sin sesión: invita a crear una cuenta o entrar, y deja ir a los alimentos sin cuenta.
import { CalendarCheck, ChartLine, UtensilsCrossed } from 'lucide-react';
import { AccesosRapidos } from '../../components/AccesosRapidos';
import { BotonEnlace } from '../../components/ui/Boton';
import { Tarjeta } from '../../components/ui/Tarjeta';

const PASOS = [
  { icono: UtensilsCrossed, titulo: 'Armá tus comidas', texto: 'Con los alimentos que comés, en gramos o en unidades.' },
  { icono: CalendarCheck, titulo: 'Armá tu dieta', texto: 'Cada comida en su día y su horario. Te decimos si te alcanza.' },
  { icono: ChartLine, titulo: 'Seguila día a día', texto: 'Marcá lo que comiste y mirá cuánto llevás.' },
];

export function InicioInvitado() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6">
        <Tarjeta className="overflow-hidden">
          <div className="bg-gradient-to-br from-marca-600 to-marca-800 p-6 text-white sm:p-8">
            <img src="/moai.png" alt="" className="size-16 rounded-2xl ring-4 ring-white/20" />
            <h1 className="mt-5 text-2xl font-semibold tracking-tight sm:text-3xl">Tu dieta, comida por comida</h1>
            <p className="mt-2 max-w-xl text-marca-100">
              Bizz Fitness calcula las calorías que necesitás por día, te ayuda a armar una dieta semanal y te avisa a la hora de cada comida.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <BotonEnlace to="/registro" variante="blanco">
                Crear una cuenta
              </BotonEnlace>
              <BotonEnlace to="/login" variante="sobreColor">
                Ya tengo cuenta
              </BotonEnlace>
            </div>
          </div>
          <ol className="grid gap-px bg-slate-100 sm:grid-cols-3">
            {PASOS.map(({ icono: Icono, titulo, texto }, i) => (
              <li key={titulo} className="bg-white p-5">
                <div className="flex items-center gap-2 text-marca-700">
                  <Icono className="size-5" />
                  <span className="text-xs font-semibold tracking-wide uppercase">Paso {i + 1}</span>
                </div>
                <p className="mt-2 font-medium text-slate-900">{titulo}</p>
                <p className="mt-1 text-sm text-slate-500">{texto}</p>
              </li>
            ))}
          </ol>
        </Tarjeta>
      </div>
      <aside className="space-y-3">
        <p className="px-1 text-sm font-medium text-slate-500">Para empezar</p>
        <AccesosRapidos conSesion={false} />
      </aside>
    </div>
  );
}
