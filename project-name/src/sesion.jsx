import { useState } from 'react'
import { api } from './api.js'
import { navegar, usePedido, useSesion } from './hooks.js'
import { Avatar, ContenidoPedido, Modal, Vacio } from './componentes_comunes.jsx'
import { Icono } from './iconos.jsx'

// El modelo no tiene contraseñas: iniciar sesión es elegir con qué usuario registrado se usa la app.
export function ModalIniciarSesion({ abierto, onCerrar }) {
  return (
    <Modal abierto={abierto} titulo="Iniciar sesión" onCerrar={onCerrar} ancho="chico">
      {abierto && <ListaUsuarios onElegido={onCerrar} />}
    </Modal>
  )
}

function ListaUsuarios({ onElegido }) {
  const { iniciarSesion } = useSesion()
  const pedido = usePedido(() => api.usuarios.listar())
  const [busqueda, setBusqueda] = useState('')

  const elegir = (usuario) => {
    iniciarSesion(usuario)
    onElegido()
  }

  return (
    <>
      <p className="texto-suave">Elegí tu cuenta para seguir tus objetivos, recetas y membresía.</p>
      <input className="entrada-busqueda" type="search" placeholder="Buscar por nombre o email" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      <ContenidoPedido
        pedido={pedido}
        vacio={<Vacio icono="usuarios" titulo="Todavía no hay usuarios" texto="Registrate para empezar." />}
      >
        {(usuarios) => {
          const texto = busqueda.toLowerCase()
          const filtrados = usuarios.filter((u) => `${u.nombre} ${u.email}`.toLowerCase().includes(texto))
          return (
            <ul className="lista-elegible">
              {filtrados.map((usuario) => (
                <li key={usuario.id}>
                  <button type="button" onClick={() => elegir(usuario)}>
                    <Avatar nombre={usuario.nombre} />
                    <span className="lista-elegible-texto">
                      <strong>{usuario.nombre}</strong>
                      <small>{usuario.email}</small>
                    </span>
                    <Icono nombre="entrar" />
                  </button>
                </li>
              ))}
              {filtrados.length === 0 && <li className="texto-suave">Ningún usuario coincide con la búsqueda.</li>}
            </ul>
          )
        }}
      </ContenidoPedido>
      <p className="texto-suave centrado">
        ¿No tenés cuenta?{' '}
        <a
          href="#/registro"
          onClick={onElegido}
        >
          Registrate
        </a>
      </p>
    </>
  )
}

// se muestra en las páginas que necesitan saber quién es el usuario
export function PedirSesion({ texto }) {
  const [iniciando, setIniciando] = useState(false)
  return (
    <>
      <Vacio
        icono="usuario"
        titulo="Iniciá sesión para continuar"
        texto={texto}
        accion={
          <div className="fila-botones">
            <button className="boton boton-primario" onClick={() => setIniciando(true)}>
              Iniciar sesión
            </button>
            <button className="boton boton-secundario" onClick={() => navegar('/registro')}>
              Registrarme
            </button>
          </div>
        }
      />
      <ModalIniciarSesion abierto={iniciando} onCerrar={() => setIniciando(false)} />
    </>
  )
}
