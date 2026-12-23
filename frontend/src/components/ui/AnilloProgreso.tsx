// Anillo que se llena según un porcentaje. Recibe el valor por props (input property).

/** Grosor del anillo, en unidades del dibujo (el dibujo mide 120 × 120). */
const GROSOR = 12;
const RADIO = 60 - GROSOR / 2;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;

interface Props {
  /** De 0 a 100. Si pasa de 100, el anillo queda lleno y cambia de color. */
  porcentaje: number;
  titulo: string;
  subtitulo?: string;
  tamanio?: number;
}

export function AnilloProgreso({ porcentaje, titulo, subtitulo, tamanio = 176 }: Props) {
  const lleno = Math.min(Math.max(porcentaje, 0), 100);
  const excedido = porcentaje > 100;
  return (
    <div className="relative grid place-items-center" style={{ width: tamanio, height: tamanio }}>
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" role="img" aria-label={`${Math.round(porcentaje)}%`}>
        <circle cx="60" cy="60" r={RADIO} fill="none" stroke="currentColor" strokeWidth={GROSOR} className="text-slate-100" />
        <circle
          cx="60"
          cy="60"
          r={RADIO}
          fill="none"
          stroke="currentColor"
          strokeWidth={GROSOR}
          strokeLinecap="round"
          strokeDasharray={CIRCUNFERENCIA}
          strokeDashoffset={CIRCUNFERENCIA * (1 - lleno / 100)}
          className={`transition-[stroke-dashoffset] duration-700 ease-out ${excedido ? 'text-amber-500' : 'text-marca-500'}`}
        />
      </svg>
      <div className="text-center">
        <div className="text-2xl font-semibold tracking-tight text-slate-900">{titulo}</div>
        {subtitulo && <div className="text-xs text-slate-500">{subtitulo}</div>}
      </div>
    </div>
  );
}
