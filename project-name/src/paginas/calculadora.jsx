import { useMemo, useState } from 'react'
import { api } from '../api.js'
import { CANTIDAD_INICIAL_ALIMENTO, DEMORA_FILTROS_MS } from '../config.js'
import { useDemorado, usePedido } from '../hooks.js'
import { abreviar, kcal, numero } from '../formato.js'
import { BarraCalorias, Boton, BotonIcono, ContenidoPedido, EncabezadoPagina, Tarjeta, Vacio } from '../componentes_comunes.jsx'
import { SelectorAlimento } from './alimentos.jsx'

let proximaFila = 1
const filaNueva = () => ({ clave: proximaFila++, idAlimento: '', cantidad: String(CANTIDAD_INICIAL_ALIMENTO) })

// Alcance mínimo: el usuario ingresa alimentos y cantidades y la API devuelve las calorías de cada uno y el total
export function Calculadora() {
  const alimentos = usePedido(() => api.alimentos.listar())
  const [filas, setFilas] = useState(() => [filaNueva()])

  const cambiar = (clave, cambios) => setFilas((lista) => lista.map((fila) => (fila.clave === clave ? { ...fila, ...cambios } : fila)))
  const quitar = (clave) => setFilas((lista) => (lista.length > 1 ? lista.filter((fila) => fila.clave !== clave) : [filaNueva()]))

  // solo se mandan a calcular las filas completas
  const items = useMemo(
    () => filas.filter((fila) => fila.idAlimento && Number(fila.cantidad) > 0).map((fila) => ({ idAlimento: Number(fila.idAlimento), cantidad: Number(fila.cantidad) })),
    [filas]
  )
  const itemsDemorados = useDemorado(items, DEMORA_FILTROS_MS)
  const calculo = usePedido(() => (itemsDemorados.length > 0 ? api.alimentos.calcularCalorias(itemsDemorados) : Promise.resolve(null)), JSON.stringify(itemsDemorados))
  const resultado = calculo.datos

  return (
    <div className="pagina">
      <EncabezadoPagina icono="calculadora" titulo="Calculadora de calorías" subtitulo="Sumá lo que comés: cada alimento con su cantidad y el total del día o de la comida." />

      <div className="dos-columnas">
        <Tarjeta>
          <h2 className="tarjeta-titulo">Alimentos consumidos</h2>
          <ContenidoPedido
            pedido={alimentos}
            vacio={<Vacio icono="alimento" titulo="No hay alimentos cargados" accion={<a className="boton boton-secundario" href="#/alimentos/nuevo">Registrar alimento</a>} />}
          >
            {(lista) => (
              <>
                <div className="filas-items">
                  {filas.map((fila, indice) => {
                    const alimento = lista.find((a) => String(a.id) === String(fila.idAlimento))
                    const detalle = resultado?.detalle.find((d) => String(d.idAlimento) === String(fila.idAlimento))
                    return (
                      <div className="fila-item" key={fila.clave}>
                        <span className="fila-item-numero">{indice + 1}</span>
                        <SelectorAlimento alimentos={lista} valor={fila.idAlimento} onCambio={(idAlimento) => cambiar(fila.clave, { idAlimento })} />
                        <div className="campo-control campo-cantidad">
                          <input type="number" min="0" step="any" aria-label="Cantidad" value={fila.cantidad} onChange={(e) => cambiar(fila.clave, { cantidad: e.target.value })} />
                          <span className="campo-sufijo">{alimento ? abreviar(alimento.unidadMedida) : 'g'}</span>
                        </div>
                        <span className="fila-item-kcal">{detalle ? kcal(detalle.calorias) : '—'}</span>
                        <BotonIcono icono="borrar" etiqueta="Quitar alimento" peligro onClick={() => quitar(fila.clave)} />
                      </div>
                    )
                  })}
                </div>
                <Boton variante="secundario" icono="mas" onClick={() => setFilas((lista) => [...lista, filaNueva()])}>
                  Agregar alimento
                </Boton>
              </>
            )}
          </ContenidoPedido>
        </Tarjeta>

        <Tarjeta className={`tarjeta-resumen ${calculo.cargando ? 'actualizando' : ''}`}>
          <span className="sobretitulo">Total</span>
          <div className="numero-grande">
            {numero(resultado?.total ?? 0)} <small>kcal</small>
          </div>
          {calculo.error && <p className="texto-error">{calculo.error.message}</p>}
          {resultado ? (
            <>
              <BarraCalorias items={resultado.detalle} />
              <ul className="lista-resumen">
                {resultado.detalle.map((item, indice) => (
                  <li key={`${item.idAlimento}-${indice}`}>
                    <span>
                      {item.nombre} <small>{item.marca}</small>
                    </span>
                    <span className="texto-suave">
                      {numero(item.cantidad)} {abreviar(item.unidadMedida)}
                    </span>
                    <strong>{kcal(item.calorias)}</strong>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="texto-suave">Elegí un alimento y su cantidad para ver las calorías.</p>
          )}
        </Tarjeta>
      </div>
    </div>
  )
}
