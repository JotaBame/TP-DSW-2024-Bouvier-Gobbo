// Marca chica al lado de unas kcal que no son de la tabla sino estimadas. Al pasar el mouse (o con
// un lector de pantalla) dice qué significa.
import type { Estimacion } from '../../lib/texto';

const TEXTO: Record<Exclude<Estimacion, 'no'>, string> = {
  estimada: 'Calorías estimadas',
  imprecisa: 'Calorías estimadas, pueden no ser exactas',
};

export function MarcaEstimada({ estimacion }: { estimacion: Estimacion }) {
  if (estimacion === 'no') return null;
  return (
    <abbr
      title={TEXTO[estimacion]}
      aria-label={TEXTO[estimacion]}
      className={`mr-0.5 cursor-help font-semibold no-underline ${estimacion === 'imprecisa' ? 'text-amber-600' : 'text-slate-400'}`}
    >
      ≈
    </abbr>
  );
}
