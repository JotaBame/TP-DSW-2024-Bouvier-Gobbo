// Botón transparente que aparece al bajar en una lista larga y lleva de vuelta arriba de la página.
import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

/** A partir de cuántos píxeles bajados aparece el botón. */
const APARECE_DESDE_PX = 400;

export function BotonArriba() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const revisar = () => setVisible(window.scrollY > APARECE_DESDE_PX);
    revisar();
    window.addEventListener('scroll', revisar, { passive: true });
    return () => window.removeEventListener('scroll', revisar);
  }, []);

  if (!visible) return null;
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Volver arriba"
      className="aparecer fixed right-5 bottom-24 z-30 grid size-12 place-items-center rounded-full bg-slate-900/25 text-white shadow-lg ring-1 ring-white/40 backdrop-blur-md transition hover:bg-slate-900/45 lg:bottom-8"
    >
      <ArrowUp className="size-5" />
    </button>
  );
}
