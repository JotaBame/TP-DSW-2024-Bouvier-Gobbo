// Aviso para Mis comidas y Mis dietas: el admin cambió el valor nutricional de alimentos que el usuario
// tiene en sus comidas. Cada comida deja de contar cuando el usuario la abre.
import { Link } from 'react-router';
import { Info } from 'lucide-react';
import { comidasServicio } from '../api/servicios';
import { useCarga } from '../hooks/useCarga';

export function AvisoAlimentosModificados() {
  // Si no se puede traer el aviso, no se muestra nada: no impide usar la página.
  const { datos } = useCarga(() => comidasServicio.avisos().catch(() => null), []);
  if (!datos || datos.alimentosModificados === 0) return null;
  const n = datos.alimentosModificados;
  return (
    <div role="status" className="mb-6 flex gap-3 rounded-xl bg-sky-50 p-4 text-sm text-sky-900 ring-1 ring-sky-200">
      <Info className="size-5 shrink-0" />
      <div>
        <p className="font-medium">
          {n === 1 ? '1 alimento en tus comidas fue modificado' : `${n} alimentos en tus comidas fueron modificados`}, revisá su valor nutricional.
        </p>
        <p className="mt-1">
          {datos.comidas.map((c, i) => (
            <span key={c.id}>
              {i > 0 && ', '}
              <Link to={`/comidas/${c.id}`} className="font-medium text-sky-800 underline hover:text-sky-950">
                {c.nombre}
              </Link>
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}
