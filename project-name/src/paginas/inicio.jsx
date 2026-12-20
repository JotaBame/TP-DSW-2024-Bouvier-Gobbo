import { api } from '../api.js'
import { RECETAS_EN_PORTADA } from '../config.js'
import { navegar, usePedido, useSesion } from '../hooks.js'
import { Recera } from '../bienvenida_usuario.jsx'
import { BarraBusqueda } from '../componentes_principales.jsx'
import { Icono } from '../iconos.jsx'
import { TarjetaReceta } from './recetas.jsx'
import { ResumenDeHoy } from './diario.jsx'

const ACCESOS = [
  { ruta: '/diario', icono: 'diario', titulo: 'Anotá lo que comés', texto: 'Llevá tu diario por desayuno, almuerzo, merienda y cena.' },
  { ruta: '/calculadora', icono: 'calculadora', titulo: 'Calculá tus calorías', texto: 'Elegí alimentos y cantidades y te decimos cuántas calorías suma cada uno.' },
  { ruta: '/objetivos', icono: 'objetivo', titulo: 'Elegí tu objetivo', texto: 'Bajar, mantener o aumentar: armá tu plan con fechas y recetas.' },
  { ruta: '/alimentos/nuevo', icono: 'alimento', titulo: 'Registrá un alimento', texto: 'Cargá su marca, calorías y valor nutricional cada 100 g.' },
  { ruta: '/membresia', icono: 'membresia', titulo: 'Hacete miembro', texto: 'Desbloqueá funciones exclusivas con una membresía.' },
]

export function Inicio() {
  const { usuario } = useSesion()
  const recetas = usePedido(() => api.recetas.listar())

  return (
    <div className="pagina">
      <section className="portada">
        <h1 className="portada-titulo">{usuario ? `¡Hola, ${usuario.nombre}!` : 'Comé rico, comé con objetivo'}</h1>
        <p className="portada-texto">Buscá recetas, sumá calorías y seguí tu dieta en un solo lugar.</p>
        <BarraBusqueda onBuscar={(texto) => navegar(texto ? `/recetas?nombre=${encodeURIComponent(texto)}` : '/recetas')} />
      </section>

      {usuario && <ResumenDeHoy usuario={usuario} />}

      <div className="grilla-accesos">
        {ACCESOS.map((acceso) => (
          <a key={acceso.ruta} href={`#${acceso.ruta}`} className="acceso">
            <span className="acceso-icono">
              <Icono nombre={acceso.icono} tamano={22} />
            </span>
            <strong>{acceso.titulo}</strong>
            <span>{acceso.texto}</span>
          </a>
        ))}
      </div>

      <Recera />

      {recetas.datos?.length > 0 && (
        <section className="seccion">
          <div className="seccion-encabezado">
            <h2>Últimas recetas publicadas</h2>
            <a href="#/recetas" className="enlace">
              Ver todas
            </a>
          </div>
          <div className="grilla-tarjetas">
            {recetas.datos.slice(0, RECETAS_EN_PORTADA).map((receta) => (
              <TarjetaReceta key={receta.id} receta={receta} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
