// Cita de las fuentes de los datos de alimentos. La licencia de ARGENFOODS pide citar
// a los autores, a los titulares y la referencia electrónica completa; la de Open Food Facts (ODbL), nombrar la base y su licencia.
const FUENTE = {
  nombre: 'ARGENFOODS, Tabla de Composición de Alimentos',
  titular: '© 2024, Universidad Nacional de Luján',
  autores: 'Compilación: Sara J. Closa, M.C. de Landeta. Programador y diseño web: Mariano Santinelli.',
  url: 'https://www.argenfood.unlu.edu.ar/Tablas/Tabla.htm',
  nota: 'Todos los datos que contiene son analíticos o calculados a partir de esos valores.',
  estimadas:
    'Las kcal de las variedades marcadas "(kcal estimadas)" no son de la tabla: las calculamos con los mismos factores que usa ARGENFOODS (proteínas y carbohidratos 4 kcal/g, lípidos 9 kcal/g).',
  // Página de fuentes de la tabla, tal cual.
  fuentes: [
    'Centro de Investigación en Tecnología Pesquera (CITEP) - Mar del Plata',
    'Industria',
    'Instituto de Investigación y Desarrollo en Tecnología Pesquera (INIDEP) - Mar del Plata',
    'Instituto de Tecnología de Carnes - INTA Castelar',
    'Instituto Nacional de tecnología industrial - Centro de investigación y tecnología de carnes - INTI Carnes',
    'Literatura científica',
    'Tabla de Composición Química de Alimentos - Instituto Nacional de Nutrición, ed. 1945',
    'Universidad de Buenos Aires - Facultad de Farmacia y Bioquímica',
    'Universidad Nacional de Jujuy - Centro de Investigación en Tecnología de Alimentos',
    'Universidad Nacional de La Plata - Facultad de Medicina (Programa PROPIA)',
    'Universidad Nacional de Luján - Programa de Composición de Alimentos y Base de Datos de Composición',
    'Universidad Nacional de Mar del Plata - Facultad de Ciencias Exactas y Naturales',
    'Universidad Nacional del Litoral - Fac. de Bioquímica y Cs. Biológicas - Cátedra de Bromatología',
  ],
};

const OPEN_FOOD_FACTS = {
  url: 'https://world.openfoodfacts.org',
  licencia: 'https://opendatacommons.org/licenses/odbl/1-0/',
};

/**
 * "conBarraInferior": en la app logueada deja lugar abajo para la barra del celular.
 * En las pantallas sin sesión no hay barra, así que no hace falta.
 */
export function FuenteDatos({ conBarraInferior = true }: { conBarraInferior?: boolean }) {
  return (
    <footer className={`border-t-[6px] border-gris bg-white pt-4 text-center text-xs text-slate-500 lg:pb-6 ${conBarraInferior ? 'pb-28' : 'pb-6'}`}>
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-10">
        <p>
          Datos de alimentos: {FUENTE.nombre}, {FUENTE.titular}. {FUENTE.autores}{' '}
          <a href={FUENTE.url} target="_blank" rel="noreferrer" className="underline hover:text-slate-800">
            {FUENTE.url}
          </a>
        </p>
        <p className="mt-1">
          Productos envasados: datos de{' '}
          <a href={OPEN_FOOD_FACTS.url} target="_blank" rel="noreferrer" className="underline hover:text-slate-800">
            Open Food Facts
          </a>
          , disponibles bajo la{' '}
          <a href={OPEN_FOOD_FACTS.licencia} target="_blank" rel="noreferrer" className="underline hover:text-slate-800">
            Open Database License
          </a>
          . Los cargan voluntarios desde los envases: pueden faltar, estar incompletos o desactualizados. Si el envase no trae
          las kcal, las estimamos a partir del propio envase o de productos parecidos, y el producto dice "(kcal estimadas)"
          o, si la estimación puede errar bastante, "(kcal estimadas, posiblemente imprecisas)".
        </p>
        <details className="mt-1">
          <summary className="cursor-pointer hover:text-slate-800">Fuentes de la tabla</summary>
          <ul className="mt-2 space-y-0.5">
            {FUENTE.fuentes.map((fuente) => (
              <li key={fuente}>{fuente}</li>
            ))}
          </ul>
          <p className="mt-2">{FUENTE.nota}</p>
          <p className="mt-1">{FUENTE.estimadas}</p>
        </details>
      </div>
    </footer>
  );
}
