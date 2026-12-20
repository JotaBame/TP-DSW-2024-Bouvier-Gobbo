import { useState } from 'react'
import { api } from '../api.js'
import { DEMORA_FILTROS_MS } from '../config.js'
import { navegar, useDemorado, usePedido, useSesion } from '../hooks.js'
import { kcal } from '../formato.js'
import { Avatar, BarraCalorias, Boton, ContenidoPedido, EncabezadoPagina, Insignia, Vacio } from '../componentes_comunes.jsx'
import { Icono } from '../iconos.jsx'

// Listado de recetas => detalle completo de la receta
export function Recetas({ busquedaInicial = '' }) {
  const { usuario } = useSesion()
  const [nombre, setNombre] = useState(busquedaInicial)
  const [soloMias, setSoloMias] = useState(false)
  const filtros = { nombre: useDemorado(nombre, DEMORA_FILTROS_MS), idAutor: soloMias && usuario ? usuario.id : '' }
  const recetas = usePedido(() => api.recetas.listar(filtros), JSON.stringify(filtros))
  const hayFiltros = nombre !== '' || filtros.idAutor !== ''

  return (
    <div className="pagina">
      <EncabezadoPagina
        icono="receta"
        titulo="Recetas"
        subtitulo="Cada receta con sus ingredientes y las calorías que suma."
        acciones={
          <Boton icono="mas" onClick={() => navegar('/recetas/nueva')}>
            Nueva receta
          </Boton>
        }
      />

      <div className="barra-filtros">
        <label className="entrada-con-icono">
          <Icono nombre="buscar" />
          <input type="search" placeholder="Buscar recetas por nombre" aria-label="Buscar recetas" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </label>
        {usuario && (
          <div className="selector-segmentado" role="group" aria-label="Qué recetas mostrar">
            <button type="button" className={!soloMias ? 'activo' : ''} onClick={() => setSoloMias(false)}>
              Todas
            </button>
            <button type="button" className={soloMias ? 'activo' : ''} onClick={() => setSoloMias(true)}>
              Mis recetas
            </button>
          </div>
        )}
      </div>

      <div className={recetas.cargando ? 'actualizando' : ''}>
        <ContenidoPedido
          pedido={recetas}
          vacio={
            <Vacio
              icono="receta"
              titulo={hayFiltros ? 'Ninguna receta coincide con la búsqueda' : 'Todavía no hay recetas'}
              texto={hayFiltros ? 'Probá con otro nombre.' : 'Publicá la primera con sus ingredientes.'}
            />
          }
        >
          {(lista) => (
            <div className="grilla-tarjetas">
              {lista.map((receta) => (
                <TarjetaReceta key={receta.id} receta={receta} />
              ))}
            </div>
          )}
        </ContenidoPedido>
      </div>
    </div>
  )
}

// tarjeta de una receta: se usa en el listado y en la portada
export function TarjetaReceta({ receta }) {
  const cantidadIngredientes = receta.alimentos.length
  return (
    <a href={`#/recetas/${receta.id}`} className="tarjeta tarjeta-enlace tarjeta-receta">
      <div className="tarjeta-receta-encabezado">
        <strong className="tarjeta-receta-titulo">{receta.nombre}</strong>
        <Insignia tono="marca" icono="fuego">
          {kcal(receta.caloriasTotales)}
        </Insignia>
      </div>
      <p className="tarjeta-receta-descripcion">{receta.Descripcion}</p>
      <BarraCalorias items={receta.alimentos} />
      <div className="tarjeta-receta-pie">
        <span className="autor">
          <Avatar nombre={receta.nombreAutor} />
          {receta.nombreAutor}
        </span>
        <span className="texto-suave chico">
          {cantidadIngredientes} {cantidadIngredientes === 1 ? 'ingrediente' : 'ingredientes'}
        </span>
      </div>
    </a>
  )
}
