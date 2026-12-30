import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Logo } from '../../layouts/AppLayout';

/** Qué tanto se ve la foto de fondo del panel verde (0 a 1). */
const OPACIDAD_FOTO = 0.35;

/** Marco de las pantallas de login y registro: formulario a la izquierda, panel de marca a la derecha. */
export function AuthLayout({ titulo, subtitulo, children, ancho = 'max-w-sm' }: { titulo: string; subtitulo: ReactNode; children: ReactNode; ancho?: string }) {
  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className={`aparecer mx-auto w-full ${ancho}`}>
          <Link to="/" aria-label="Ir al inicio" className="block rounded-2xl py-2 transition hover:opacity-80">
            <Logo tamanio="grande" />
          </Link>
          <h1 className="mt-8 text-2xl font-semibold tracking-tight text-slate-900">{titulo}</h1>
          <p className="mt-2 text-sm text-slate-500">{subtitulo}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <PanelDeMarca />
    </div>
  );
}

/** El panel verde con la foto de fondo, luces que se mueven despacio y el lema. */
function PanelDeMarca() {
  return (
    <div className="relative hidden overflow-hidden border-l-[6px] border-gris bg-slate-950 lg:block">
      {/* La foto, a todo el panel y semitransparente */}
      <img src="/fondo-panel.png" alt="" style={{ opacity: OPACIDAD_FOTO }} className="absolute inset-0 size-full scale-105 object-cover object-top blur-[1.5px] saturate-150" />
      {/* Verde por encima, que deja ver la foto */}
      <div className="absolute inset-0 bg-gradient-to-br from-marca-600/80 via-marca-800/70 to-teal-950/90 mix-blend-multiply" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_30%,rgb(2_6_23/0.75))]" />
      {/* Luces */}
      <div className="aura absolute -top-32 -right-24 size-[30rem] rounded-full bg-marca-400/30 blur-3xl" />
      <div className="aura aura-lenta absolute -bottom-40 -left-24 size-[34rem] rounded-full bg-teal-300/25 blur-3xl" />
      <div className="absolute inset-0 bg-[linear-gradient(transparent_0,transparent_3px,rgb(255_255_255/0.025)_3px,rgb(255_255_255/0.025)_4px)] bg-[length:100%_4px]" />

      <div className="relative flex h-full flex-col justify-end p-12 text-white">
        <p className="mb-4 text-xs font-semibold tracking-[0.3em] text-marca-200 uppercase">Bizz Fitness</p>
        <p className="max-w-md text-4xl leading-tight font-black tracking-tight [text-shadow:0_2px_24px_rgb(16_185_129/0.6)]">
          Armá tus comidas, planificá tu semana y seguí lo que comés cada día.
        </p>
        <p className="mt-4 max-w-md text-marca-100/90 [text-shadow:0_1px_8px_rgb(0_0_0/0.6)]">
          Bizz Fitness calcula las calorías por vos y te avisa cuando llega la hora de cada comida.
        </p>
      </div>
    </div>
  );
}
