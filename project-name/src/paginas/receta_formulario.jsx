import { useState } from 'react'
import { api } from '../api.js'
import { CANTIDAD_INICIAL_ALIMENTO } from '../config.js'
import { CAMPOS_RECETA } from '../campos.js'
import { navegar, useAccion, usePedido, useAvisos, useSesion } from '../hooks.js'
import { abreviar, caloriasDe, kcal, numero } from '../formato.js'
import { BarraCalorias, Boton, BotonIcono, Cargando, ContenidoPedido, EncabezadoPagina, FormularioEntidad, Tarjeta, Vacio } from '../componentes_comunes.jsx'
import { PedirSesion } from '../sesion.jsx'
import { SelectorAlimento } from './alimentos.jsx'


let proximaFila = 1
const filaNueva = () => ({ clave: proximaFila++, idAlimento: '', cantidad: String(CANTIDAD_INICIAL_ALIMENTO) })

// CUU Registrar receta: la receta del usuario con la sesión iniciada y sus ingredientes (AlimentoReceta)
export function RegistrarReceta() {
  const { usuario, cargando } = useSesion()
  return (
    <div className="pagina">
      <EncabezadoPagina icono="receta" titulo="Nueva receta" subtitulo="Elegí los ingredientes y mirá cuántas calorías suma." onVolver={() => navegar('/recetas')} />
      {cargando ? <Cargando /> : usuario ? <FormularioReceta autor={usuario} /> : <PedirSesion texto="Las recetas se publican a nombre de un usuario." />}
    </div>
  )
}

function FormularioReceta({ autor }) {
  const alimentos = usePedido(() => api.alimentos.listar())
  const { ejecutar } = useAccion()
  const { avisar } = useAvisos()
  const [filas, setFilas] = useState(() => [filaNueva()])

  const cambiar = (clave, cambios) => setFilas((lista) => lista.map((fila) => (fila.clave === clave ? { ...fila, ...cambios } : fila)))
  const completas = filas.filter((fila) => fila.idAlimento && Number(fila.cantidad) > 0)

  const registrar = async (datos) => {
    if (completas.length === 0) {
      avisar('Agregá al menos un ingrediente con su cantidad', 'peligro')
      return
    }
    const { ok, resultado } = await ejecutar(async () => {
      const receta = await api.recetas.crear({ ...datos, idAutor: autor.id })
      try {
        for (const fila of completas) {
          await api.alimentoRecetas.crear({ idRecetaAsociada: receta.id, idAlimento: Number(fila.idAlimento), cantidadPorUnidad: Number(fila.cantidad) })
        }
      } catch (error) {
        // si falla un ingrediente se deshace el alta para no dejar la receta a medias
        await api.recetas.borrar(receta.id).catch(() => {})
        throw error
      }
      return receta
    }, 'Receta publicada')
    if (ok) navegar(`/recetas/${resultado.id}`)
  }

  return (
    <ContenidoPedido
      pedido={alimentos}
      vacio={<Vacio icono="alimento" titulo="No hay alimentos cargados" texto="Registrá alimentos para poder usarlos como ingredientes." />}
    >
      {(lista) => {
        const items = completas.map((fila) => {
          const alimento = lista.find((a) => a.id === Number(fila.idAlimento))
          return { nombre: alimento.nombre, calorias: caloriasDe(alimento, fila.cantidad) }
        })
        const total = items.reduce((suma, item) => suma + item.calorias, 0)
        const elegidos = filas.map((fila) => Number(fila.idAlimento)).filter(Boolean)

        return (
          <div className="dos-columnas dos-columnas-ancha">
            <Tarjeta>
              <FormularioEntidad campos={CAMPOS_RECETA} onEnviar={registrar} onCancelar={() => navegar('/recetas')} textoBoton="Publicar receta">
                <div className="subseccion">
                  <div className="subseccion-encabezado">
                    <h3>Ingredientes</h3>
                    <Boton variante="secundario" icono="mas" chico onClick={() => setFilas((l) => [...l, filaNueva()])}>
                      Agregar ingrediente
                    </Boton>
                  </div>
                  <div className="filas-items">
                    {filas.map((fila, indice) => {
                      const alimento = lista.find((a) => a.id === Number(fila.idAlimento))
                      return (
                        <div className="fila-item" key={fila.clave}>
                          <span className="fila-item-numero">{indice + 1}</span>
                          <SelectorAlimento alimentos={lista} valor={fila.idAlimento} excluir={elegidos} onCambio={(idAlimento) => cambiar(fila.clave, { idAlimento })} />
                          <div className="campo-control campo-cantidad">
                            <input type="number" min="0" step="any" aria-label="Cantidad" value={fila.cantidad} onChange={(e) => cambiar(fila.clave, { cantidad: e.target.value })} />
                            <span className="campo-sufijo">{alimento ? abreviar(alimento.unidadMedida) : 'g'}</span>
                          </div>
                          <span className="fila-item-kcal">{alimento ? kcal(caloriasDe(alimento, fila.cantidad)) : '—'}</span>
                          <BotonIcono
                            icono="borrar"
                            etiqueta="Quitar ingrediente"
                            peligro
                            onClick={() => setFilas((l) => (l.length > 1 ? l.filter((f) => f.clave !== fila.clave) : [filaNueva()]))}
                          />
                        </div>
                      )
                    })}
                  </div>
                </div>
              </FormularioEntidad>
            </Tarjeta>

            <Tarjeta className="tarjeta-resumen">
              <span className="sobretitulo">Calorías de la receta</span>
              <div className="numero-grande">
                {numero(total)} <small>kcal</small>
              </div>
              <BarraCalorias items={items} />
              <p className="texto-suave chico">Publicada por {autor.nombre}.</p>
            </Tarjeta>
          </div>
        )
      }}
    </ContenidoPedido>
  )
}
