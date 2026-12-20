import { api } from '../api.js'
import { navegar, useAccion, useSesion } from '../hooks.js'
import { EncabezadoPagina, FormularioEntidad, Tarjeta } from '../componentes_comunes.jsx'
import { Icono } from '../iconos.jsx'
import { CAMPOS_USUARIO } from '../campos.js'

const BENEFICIOS = [
  { icono: 'objetivo', texto: 'Elegí tu objetivo y seguí tu progreso' },
  { icono: 'receta', texto: 'Publicá recetas con sus calorías' },
  { icono: 'calculadora', texto: 'Sumá las calorías de lo que comés' },
]

// CUU Registrar usuario: crea la cuenta, inicia la sesión y lleva a elegir el objetivo
export function Registro() {
  const { iniciarSesion } = useSesion()
  const { ejecutar } = useAccion()

  const registrar = async (datos) => {
    const { ok, resultado } = await ejecutar(() => api.usuarios.crear(datos), `¡Bienvenido a Bizz Fitness, ${datos.nombre}!`)
    if (ok) {
      iniciarSesion(resultado)
      navegar('/objetivos')
    }
  }

  return (
    <div className="pagina">
      <EncabezadoPagina icono="usuario" titulo="Crear tu cuenta" subtitulo="Con tu peso y altura armamos tu punto de partida." />
      <div className="dos-columnas dos-columnas-ancha">
        <Tarjeta>
          <FormularioEntidad campos={CAMPOS_USUARIO} onEnviar={registrar} onCancelar={() => navegar('/')} textoBoton="Crear cuenta" />
        </Tarjeta>
        <Tarjeta className="tarjeta-beneficios">
          <img src="/moai.png" alt="" className="tarjeta-beneficios-logo" />
          <h2 className="tarjeta-titulo">Con tu cuenta podés</h2>
          <ul>
            {BENEFICIOS.map((beneficio) => (
              <li key={beneficio.texto}>
                <span className="acceso-icono">
                  <Icono nombre={beneficio.icono} tamano={18} />
                </span>
                {beneficio.texto}
              </li>
            ))}
          </ul>
        </Tarjeta>
      </div>
    </div>
  )
}
