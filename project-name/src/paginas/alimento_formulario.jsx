import { useState } from 'react'
import { api } from '../api.js'
import { CANTIDAD_BASE_NUTRICIONAL } from '../config.js'
import { CAMPOS_ALIMENTO } from '../campos.js'
import { navegar, useAccion, usePedido } from '../hooks.js'
import { abreviar } from '../formato.js'
import { Boton, BotonIcono, ContenidoPedido, EncabezadoPagina, FormularioEntidad, Tarjeta } from '../componentes_comunes.jsx'


let proximaFila = 1
const filaNueva = () => ({ clave: proximaFila++, idNutriente: '', cantidad: '' })

// CUU Registrar alimento: datos del alimento + su valor nutricional cada 100 g o ml
export function RegistrarAlimento() {
  const nutrientes = usePedido(() => api.nutrientes.listar())
  const { ejecutar } = useAccion()
  const [filas, setFilas] = useState([])

  const cambiar = (clave, cambios) => setFilas((lista) => lista.map((fila) => (fila.clave === clave ? { ...fila, ...cambios } : fila)))
  const usados = filas.map((fila) => Number(fila.idNutriente)).filter(Boolean)

  const registrar = async (datos) => {
    const valores = filas.filter((fila) => fila.idNutriente && fila.cantidad !== '')
    const { ok, resultado } = await ejecutar(async () => {
      const alimento = await api.alimentos.crear(datos)
      try {
        for (const valor of valores) {
          await api.alimentoNutrientes.crear({ idAlimento: alimento.id, idNutriente: Number(valor.idNutriente), cantidad: Number(valor.cantidad) })
        }
      } catch (error) {
        // si falla un valor nutricional se deshace el alta para no dejar el alimento a medias
        await api.alimentos.borrar(alimento.id).catch(() => {})
        throw error
      }
      return alimento
    }, 'Alimento registrado')
    if (ok) navegar(`/alimentos/${resultado.id}`)
  }

  return (
    <div className="pagina pagina-angosta">
      <EncabezadoPagina icono="alimento" titulo="Registrar alimento" subtitulo="El mismo alimento puede cargarse una vez por marca." onVolver={() => navegar('/alimentos')} />
      <Tarjeta>
        <FormularioEntidad campos={CAMPOS_ALIMENTO} onEnviar={registrar} onCancelar={() => navegar('/alimentos')} textoBoton="Registrar alimento">
          <div className="subseccion">
            <div className="subseccion-encabezado">
              <div>
                <h3>Valor nutricional</h3>
                <p className="texto-suave chico">Cantidad de cada nutriente cada {CANTIDAD_BASE_NUTRICIONAL} g o ml. Podés agregarlo después.</p>
              </div>
              <Boton variante="secundario" icono="mas" chico onClick={() => setFilas((lista) => [...lista, filaNueva()])}>
                Agregar nutriente
              </Boton>
            </div>
            <ContenidoPedido pedido={nutrientes}>
              {(lista) => (
                <div className="filas-items">
                  {filas.map((fila) => {
                    const nutriente = lista.find((n) => n.id === Number(fila.idNutriente))
                    return (
                      <div className="fila-item fila-item-simple" key={fila.clave}>
                        <select aria-label="Nutriente" value={fila.idNutriente} onChange={(e) => cambiar(fila.clave, { idNutriente: e.target.value })}>
                          <option value="" disabled>
                            Elegí un nutriente
                          </option>
                          {lista
                            .filter((n) => !usados.includes(n.id) || n.id === Number(fila.idNutriente))
                            .map((n) => (
                              <option key={n.id} value={n.id}>
                                {n.nombre}
                              </option>
                            ))}
                        </select>
                        <div className="campo-control campo-cantidad">
                          <input type="number" min="0" step="any" aria-label="Cantidad" placeholder="0" value={fila.cantidad} onChange={(e) => cambiar(fila.clave, { cantidad: e.target.value })} />
                          <span className="campo-sufijo">{nutriente ? abreviar(nutriente.unidadMedida) : '—'}</span>
                        </div>
                        <BotonIcono icono="borrar" etiqueta="Quitar nutriente" peligro onClick={() => setFilas((l) => l.filter((f) => f.clave !== fila.clave))} />
                      </div>
                    )
                  })}
                </div>
              )}
            </ContenidoPedido>
          </div>
        </FormularioEntidad>
      </Tarjeta>
    </div>
  )
}
