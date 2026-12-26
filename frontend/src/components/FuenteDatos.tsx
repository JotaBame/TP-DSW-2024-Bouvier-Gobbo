// Cita de la fuente de los datos de alimentos. La licencia de ARGENFOODS pide citar
// a los autores, a los titulares y la referencia electrónica completa.
const FUENTE = {
  nombre: 'ARGENFOODS, Tabla de Composición de Alimentos',
  titular: 'Universidad Nacional de Luján',
  url: 'https://www.argenfood.unlu.edu.ar/Tablas/Tabla.htm',
};

export function FuenteDatos() {
  return (
    <footer className="mx-auto w-full max-w-5xl px-4 pb-28 text-center text-xs text-slate-400 sm:px-6 lg:px-10 lg:pb-6">
      Datos de alimentos: {FUENTE.nombre}, {FUENTE.titular}.{' '}
      <a href={FUENTE.url} target="_blank" rel="noreferrer" className="underline hover:text-slate-600">
        {FUENTE.url}
      </a>
    </footer>
  );
}
