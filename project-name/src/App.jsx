 import {Benvenuti} from './bienvenida_usuario';
import { useRuta } from './hooks.js';
import { Icono } from './iconos.jsx';
import { Vacio } from './componentes_comunes.jsx';
import { Inicio } from './paginas/inicio.jsx';
import { Calculadora } from './paginas/calculadora.jsx';
import { Diario } from './paginas/diario.jsx';
import { Alimentos } from './paginas/alimentos.jsx';
import { AlimentoDetalle } from './paginas/alimento_detalle.jsx';
import { RegistrarAlimento } from './paginas/alimento_formulario.jsx';
import { Recetas } from './paginas/recetas.jsx';
import { RecetaDetalle } from './paginas/receta_detalle.jsx';
import { RegistrarReceta } from './paginas/receta_formulario.jsx';
import { Objetivos } from './paginas/objetivos.jsx';
import { Membresia } from './paginas/membresia.jsx';
import { Nutrientes } from './paginas/nutrientes.jsx';
import { Usuarios } from './paginas/usuarios.jsx';
import { Registro } from './paginas/registro.jsx';

// secciones del menú: 'ruta' es lo que va después de #/
const SECCIONES = [
  { ruta: '', titulo: 'Inicio', icono: 'inicio' },
  { ruta: 'calculadora', titulo: 'Calculadora', icono: 'calculadora' },
  { ruta: 'diario', titulo: 'Mi día', icono: 'diario' },
  { ruta: 'alimentos', titulo: 'Alimentos', icono: 'alimento' },
  { ruta: 'recetas', titulo: 'Recetas', icono: 'receta' },
  { ruta: 'objetivos', titulo: 'Mi objetivo', icono: 'objetivo' },
  { ruta: 'membresia', titulo: 'Membresía', icono: 'membresia' },
  { ruta: 'nutrientes', titulo: 'Nutrientes', icono: 'nutriente' },
  { ruta: 'usuarios', titulo: 'Usuarios', icono: 'usuarios' },
];

// elige la página según la ruta: ej #/recetas/3 => partes ['recetas', '3']
function Pagina({ partes, query }) {
  const [seccion = '', detalle] = partes;
  switch (seccion) {
    case '': return <Inicio />;
    case 'calculadora': return <Calculadora />;
    case 'diario': return <Diario fechaInicial={query.fecha} />;
    case 'alimentos':
      if (detalle === 'nuevo') return <RegistrarAlimento />;
      return detalle ? <AlimentoDetalle id={detalle} /> : <Alimentos />;
    case 'recetas':
      if (detalle === 'nueva') return <RegistrarReceta />;
      return detalle ? <RecetaDetalle id={detalle} /> : <Recetas busquedaInicial={query.nombre} />;
    case 'objetivos': return <Objetivos />;
    case 'membresia': return <Membresia />;
    case 'nutrientes': return <Nutrientes />;
    case 'usuarios': return <Usuarios />;
    case 'registro': return <Registro />;
    default:
      return <Vacio icono="alerta" titulo="Esta página no existe" accion={<a className="boton boton-secundario" href="#/">Volver al inicio</a>} />;
  }
}

function App() {
  const { partes, query } = useRuta();
  const seccionActual = partes[0] ?? '';

  return (
    <>
      <div className={'top'}>
        <div className="top-contenido">
          <Benvenuti />
        </div>
        <nav className="navegacion" aria-label="Secciones">
          {SECCIONES.map((seccion) => (
            <a
              key={seccion.ruta}
              href={`#/${seccion.ruta}`}
              className={`navegacion-enlace ${seccionActual === seccion.ruta ? 'activo' : ''}`}
              aria-current={seccionActual === seccion.ruta ? 'page' : undefined}
            >
              <Icono nombre={seccion.icono} />
              <span>{seccion.titulo}</span>
            </a>
          ))}
        </nav>
      </div>

      <main className={'bottom'}>
        {/* la key hace que al cambiar de página se reinicie su estado */}
        <Pagina key={partes.join('/')} partes={partes} query={query} />
      </main>

      <footer className="pie">
        <img src="moai.png" alt="" width={28} height={28} className="logo" />
        <span>Bizz Fitness · TP Desarrollo de Software 2024</span>
      </footer>
    </>
  );
}

export default App
