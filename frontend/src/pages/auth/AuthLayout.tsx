import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Logo } from '../../layouts/AppLayout';

/** Marco de las pantallas de login y registro: formulario a la izquierda, imagen de marca a la derecha. */
export function AuthLayout({ titulo, subtitulo, children, ancho = 'max-w-sm' }: { titulo: string; subtitulo: ReactNode; children: ReactNode; ancho?: string }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className={`aparecer mx-auto w-full ${ancho}`}>
          <Link to="/" aria-label="Ir al inicio" className="inline-block">
            <Logo />
          </Link>
          <h1 className="mt-10 text-2xl font-semibold tracking-tight text-slate-900">{titulo}</h1>
          <p className="mt-2 text-sm text-slate-500">{subtitulo}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-marca-600 via-marca-700 to-teal-900 lg:block">
        <div className="absolute -top-24 -right-24 size-96 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-32 -left-16 size-[28rem] rounded-full bg-teal-300/20 blur-3xl" />
        <div className="relative flex h-full flex-col justify-end p-12 text-white">
          <p className="max-w-md text-3xl leading-tight font-semibold tracking-tight">Armá tus comidas, planificá tu semana y seguí lo que comés cada día.</p>
          <p className="mt-4 max-w-md text-marca-100">Bizz Fitness calcula las calorías por vos y te avisa cuando llega la hora de cada comida.</p>
        </div>
      </div>
    </div>
  );
}
