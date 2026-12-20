import { useState } from 'react'
import { api } from '../api.js'
import { navegar, useAccion, usePedido, useSesion } from '../hooks.js'
import { abreviar, kcal, numero } from '../formato.js'
import {
  Avatar,
  BarraCalorias,
  Boton,
  BotonIcono,
  ConfirmarBorrado,
  ContenidoPedido,
  EncabezadoPagina,
  FormularioEntidad,
  Insignia,
  Modal,
  Tarjeta,
  Vacio,
} from '../componentes_comunes.jsx'
import { CAMPOS_RECETA } from '../campos.js'

// detalle completo de una receta: datos, ingredientes con sus calorías y el total (CRUD de AlimentoReceta incluido)
export function RecetaDetalle({ id }) {
  const { usuario } = useSesion()
  const pedido = usePedido(() => api.recetas.obtener(id), id)
  const { ejecutar, enCurso } = useAccion()
  const [editando, setEditando] = useState(false)
  const [borrando, setBorrando] = useState(false)

  const guardar = async (datos) => {
    const { ok } = await ejecutar(() => api.recetas.actualizar(id, { ...datos, idAutor: pedido.datos.idAutor }), 'Receta actualizada')
    if (ok) {
      setEditando(false)
      pedido.recargar()
    }
  }

  const borrar = async () => {
    const { ok } = await ejecutar(() => api.recetas.borrar(id), 'Receta borrada')
    setBorrando(false)
    if (ok) navegar('/recetas')
  }

  return (
    <div className="pagina">
      <ContenidoPedido pedido={pedido}>
        {(receta) => (
          <>
            <EncabezadoPagina
              titulo={receta.nombre}
              onVolver={() => navegar('/recetas')}
              acciones={
                <>
                  <Boton variante="secundario" icono="editar" onClick={() => setEditando(true)}>
                    Editar
                  </Boton>
                  <Boton variante="peligro" icono="borrar" onClick={() => setBorrando(true)}>
                    Borrar
                  </Boton>
                </>
              }
            />

            <div className="dos-columnas dos-columnas-ancha">
              <div className="columna">
                <Tarjeta>
                  <div className="autor autor-grande">
                    <Avatar nombre={receta.nombreAutor} />
                    <span>
                      Receta de <strong>{receta.nombreAutor}</strong>
                    </span>
                    {usuario?.id === receta.idAutor && <Insignia tono="info">Tu receta</Insignia>}
                  </div>
                  <h2 className="tarjeta-titulo">Preparación</h2>
                  <p className="texto-preparacion">{receta.Descripcion}</p>
                </Tarjeta>
                <Ingredientes receta={receta} alCambiar={pedido.recargar} />
              </div>

              <Tarjeta className="tarjeta-resumen">
                <span className="sobretitulo">Calorías totales</span>
                <div className="numero-grande">
                  {numero(receta.caloriasTotales)} <small>kcal</small>
                </div>
                <BarraCalorias items={receta.alimentos} />
                <ul className="lista-resumen">
                  {receta.alimentos.map((item) => (
                    <li key={item.id}>
                      <span>{item.nombre}</span>
                      <strong>{kcal(item.calorias)}</strong>
                    </li>
                  ))}
                </ul>
              </Tarjeta>
            </div>

            <Modal abierto={editando} titulo="Editar receta" onCerrar={() => setEditando(false)}>
              <FormularioEntidad campos={CAMPOS_RECETA} inicial={receta} onEnviar={guardar} onCancelar={() => setEditando(false)} textoBoton="Guardar cambios" />
            </Modal>
            <ConfirmarBorrado
              abierto={borrando}
              texto={`Se va a borrar la receta ${receta.nombre} con sus ingredientes. También se quita de los objetivos que la usan.`}
              onConfirmar={borrar}
              onCerrar={() => setBorrando(false)}
              cargando={enCurso}
            />
          </>
        )}
      </ContenidoPedido>
    </div>
  )
}

// ingredientes de la receta con alta, modificación de la cantidad y baja
function Ingredientes({ receta, alCambiar }) {
  const alimentos = usePedido(() => api.alimentos.listar())
  const { ejecutar, enCurso } = useAccion()
  const [editando, setEditando] = useState(null) // null: cerrado, {}: alta, ingrediente: modificación
  const [borrando, setBorrando] = useState(null)

  const usados = receta.alimentos.map((item) => item.idAlimento)
  const disponibles = (alimentos.datos ?? []).filter((a) => !usados.includes(a.id) || a.id === editando?.idAlimento)
  const campos = [
    {
      nombre: 'idAlimento',
      etiqueta: 'Alimento',
      tipo: 'select',
      requerido: true,
      numerico: true,
      opciones: disponibles.map((a) => ({ valor: a.id, etiqueta: `${a.nombre} · ${a.marca}` })),
    },
    { nombre: 'cantidadPorUnidad', etiqueta: 'Cantidad', tipo: 'number', requerido: true, min: 0, ayuda: 'En gramos o mililitros, según el alimento.' },
  ]

  const guardar = async (datos) => {
    const esAlta = !editando.id
    const cuerpo = { ...datos, idRecetaAsociada: receta.id }
    const { ok } = await ejecutar(
      () => (esAlta ? api.alimentoRecetas.crear(cuerpo) : api.alimentoRecetas.actualizar(editando.id, cuerpo)),
      esAlta ? 'Ingrediente agregado' : 'Ingrediente actualizado'
    )
    if (ok) {
      setEditando(null)
      alCambiar()
    }
  }

  const borrar = async () => {
    const { ok } = await ejecutar(() => api.alimentoRecetas.borrar(borrando.id), 'Ingrediente quitado')
    setBorrando(null)
    if (ok) alCambiar()
  }

  return (
    <Tarjeta className="tarjeta-tabla">
      <div className="tabla-barra">
        <h2 className="tarjeta-titulo">Ingredientes</h2>
        <Boton icono="mas" chico onClick={() => setEditando({})} disabled={!alimentos.datos || disponibles.length === 0}>
          Agregar ingrediente
        </Boton>
      </div>
      {receta.alimentos.length === 0 ? (
        <Vacio icono="alimento" titulo="Sin ingredientes" texto="Agregá los alimentos que lleva la receta." />
      ) : (
        <div className="tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th>Alimento</th>
                <th className="a-la-derecha">Cantidad</th>
                <th className="a-la-derecha">Calorías</th>
                <th className="a-la-derecha">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {receta.alimentos.map((item) => (
                <tr key={item.id}>
                  <td>
                    <a href={`#/alimentos/${item.idAlimento}`} className="enlace">
                      {item.nombre}
                    </a>{' '}
                    <span className="texto-suave chico">{item.marca}</span>
                  </td>
                  <td className="a-la-derecha">
                    {numero(item.cantidadPorUnidad)} {abreviar(item.unidadMedida)}
                  </td>
                  <td className="a-la-derecha">
                    <strong>{kcal(item.calorias)}</strong>
                  </td>
                  <td className="a-la-derecha">
                    <div className="acciones-fila">
                      <BotonIcono icono="editar" etiqueta={`Editar ${item.nombre}`} onClick={() => setEditando(item)} />
                      <BotonIcono icono="borrar" etiqueta={`Quitar ${item.nombre}`} peligro onClick={() => setBorrando(item)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th colSpan={2}>Total</th>
                <th className="a-la-derecha">{kcal(receta.caloriasTotales)}</th>
                <th />
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      <Modal abierto={editando !== null} titulo={editando?.id ? `Editar ${editando.nombre}` : 'Agregar ingrediente'} onCerrar={() => setEditando(null)} ancho="chico">
        {editando && (
          <FormularioEntidad
            key={editando.id ?? 'nuevo'}
            campos={campos}
            inicial={editando}
            onEnviar={guardar}
            onCancelar={() => setEditando(null)}
            textoBoton={editando.id ? 'Guardar cambios' : 'Agregar'}
          />
        )}
      </Modal>
      <ConfirmarBorrado
        abierto={borrando !== null}
        texto={`Se va a quitar ${borrando?.nombre} de la receta.`}
        onConfirmar={borrar}
        onCerrar={() => setBorrando(null)}
        cargando={enCurso}
      />
    </Tarjeta>
  )
}
