import { useState } from 'react'
import { api } from './api.js'
import { navegar, usePedido, useSesion } from './hooks.js'
import { Avatar, Boton, Insignia } from './componentes_comunes.jsx'
import { ModalIniciarSesion } from './sesion.jsx'
import { kcal } from './formato.js'

function Benvenuti() {
  const { usuario, cerrarSesion } = useSesion()
  const [iniciando, setIniciando] = useState(false)

  return (
    <>
      <a href="#/" className="marca" aria-label="Ir al inicio">
        <img src="moai.png" alt="" width={150} height={150} className="logo" />
        <span className="marca-textos">
          <span className="marca-nombre"> Bizz Fitness</span>
          <span className="desc"> Come para verte como un stardust crusader</span>
        </span>
      </a>
      <div className="sesion">
        {usuario ? (
          <>
            <span className="sesion-usuario">
              <Avatar nombre={usuario.nombre} />
              <span className="sesion-datos">
                <strong>{usuario.nombre}</strong>
                <small>{usuario.email}</small>
              </span>
            </span>
            <button className="button button-claro" onClick={cerrarSesion}>
              Cerrar sesión
            </button>
          </>
        ) : (
          <>
            <a href="#/registro" className="button button-claro">
              Registrarse
            </a>
            <button className="button button-oscuro" onClick={() => setIniciando(true)}>
              Iniciar Sesión
            </button>
          </>
        )}
      </div>
      <ModalIniciarSesion abierto={iniciando} onCerrar={() => setIniciando(false)} />
    </>
  )
}

function Buscacion(){
  <>
    <input type="text" id="buscador" placeholder="Buscar..." />
    <ul id="resultados"></ul>

    <script>
 
    </script>
  </>
}

// la receta del día cambia cada día: se elige una de las recetas publicadas según el número de día del año
function indiceDelDia(cantidad) {
  const ahora = new Date()
  const diaDelAnio = Math.floor((ahora - new Date(ahora.getFullYear(), 0, 0)) / 86400000)
  return diaDelAnio % cantidad
}

function Recera() {
  const pedido = usePedido(() => api.recetas.listar())
  const recetas = pedido.datos ?? []
  const receta = recetas.length > 0 ? recetas[indiceDelDia(recetas.length)] : null

  return (
    <section className="receta-del-dia">
      <div className="receta-del-dia-imagen">
        <img src="cheese.png" alt="" />
      </div>
      <div className="receta-del-dia-texto">
        <div className="sobretitulo">La Receta del Dia es:</div>
        {receta ? (
          <>
            <h2>{receta.nombre}</h2>
            <p>{receta.Descripcion}</p>
            <div className="fila-insignias">
              <Insignia tono="marca" icono="fuego">
                {kcal(receta.caloriasTotales)}
              </Insignia>
              <Insignia icono="usuario">{receta.nombreAutor}</Insignia>
              <Insignia icono="alimento">{receta.alimentos.length} alimentos</Insignia>
            </div>
            <Boton variante="secundario" onClick={() => navegar(`/recetas/${receta.id}`)}>
              Ver la receta
            </Boton>
          </>
        ) : (
          <>
            <h2>{pedido.error ? 'No pudimos traer la receta' : pedido.cargando ? 'Buscando la receta…' : 'Todavía no hay recetas'}</h2>
            <p>{pedido.error ? pedido.error.message : 'Publicá la primera receta y aparecerá acá.'}</p>
          </>
        )}
      </div>
    </section>
  )
}

export { Benvenuti, Buscacion, Recera };
