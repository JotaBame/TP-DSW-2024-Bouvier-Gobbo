import { useState } from 'react'
import { api } from '../api.js'
import { CANTIDAD_BASE_NUTRICIONAL, CANTIDAD_INICIAL_ALIMENTO } from '../config.js'
import { navegar, useAccion, usePedido } from '../hooks.js'
import { abreviar, caloriasDe, kcal, numero } from '../formato.js'
import {
  Boton,
  BotonIcono,
  ConfirmarBorrado,
  ContenidoPedido,
  EncabezadoPagina,
  FormularioEntidad,
  GraficoMacros,
  ImagenAlimento,
  Insignia,
  Modal,
  Tarjeta,
  Vacio,
} from '../componentes_comunes.jsx'
import { Icono } from '../iconos.jsx'
import { CAMPOS_ALIMENTO } from '../campos.js'

// detalle de un alimento con su valor nutricional (CRUD de AlimentoNutriente incluido)
export function AlimentoDetalle({ id }) {
  const pedido = usePedido(() => api.alimentos.obtener(id), id)
  const { ejecutar, enCurso } = useAccion()
  const [editando, setEditando] = useState(false)
  const [borrando, setBorrando] = useState(false)

  const guardar = async (datos) => {
    const { ok } = await ejecutar(() => api.alimentos.actualizar(id, datos), 'Alimento actualizado')
    if (ok) {
      setEditando(false)
      pedido.recargar()
    }
  }

  const borrar = async () => {
    const { ok } = await ejecutar(() => api.alimentos.borrar(id), 'Alimento borrado')
    setBorrando(false)
    if (ok) navegar('/alimentos')
  }

  return (
    <div className="pagina">
      <ContenidoPedido pedido={pedido}>
        {(alimento) => (
          <>
            <EncabezadoPagina
              titulo={alimento.nombre}
              subtitulo={`${alimento.marca} · se mide en ${alimento.unidadMedida}`}
              onVolver={() => navegar('/alimentos')}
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

            <div className="dos-columnas">
              <div className="columna">
                <Tarjeta className="tarjeta-alimento-destacada">
                  <ImagenAlimento alimento={alimento} className="imagen-alimento-grande" />
                  <div>
                    <span className="sobretitulo">Cada {CANTIDAD_BASE_NUTRICIONAL} {abreviar(alimento.unidadMedida)}</span>
                    <div className="numero-grande">
                      {numero(alimento.calorias)} <small>kcal</small>
                    </div>
                    <Insignia tono="marca" icono="alimento">
                      {alimento.marca}
                    </Insignia>
                  </div>
                </Tarjeta>
                <Porcion alimento={alimento} />
              </div>

              <Tarjeta>
                <h2 className="tarjeta-titulo">Macronutrientes</h2>
                <GraficoMacros nutrientes={alimento.nutrientes} calorias={alimento.calorias} />
              </Tarjeta>
            </div>

            <ValoresNutricionales alimento={alimento} alCambiar={pedido.recargar} />

            <Modal abierto={editando} titulo="Editar alimento" onCerrar={() => setEditando(false)}>
              <FormularioEntidad campos={CAMPOS_ALIMENTO} inicial={alimento} onEnviar={guardar} onCancelar={() => setEditando(false)} textoBoton="Guardar cambios" />
            </Modal>
            <ConfirmarBorrado
              abierto={borrando}
              texto={`Se va a borrar ${alimento.nombre} (${alimento.marca}) con su valor nutricional. Si está en alguna receta no se podrá borrar.`}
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

// calcula al instante las calorías de una porción del alimento
function Porcion({ alimento }) {
  const [cantidad, setCantidad] = useState(String(CANTIDAD_INICIAL_ALIMENTO))
  return (
    <Tarjeta className="tarjeta-porcion">
      <Icono nombre="balanza" tamano={22} />
      <span>Una porción de</span>
      <div className="campo-control campo-cantidad">
        <input type="number" min="0" step="any" aria-label="Cantidad de la porción" value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
        <span className="campo-sufijo">{abreviar(alimento.unidadMedida)}</span>
      </div>
      <span>tiene</span>
      <strong className="texto-marca">{kcal(caloriasDe(alimento, cantidad))}</strong>
    </Tarjeta>
  )
}

// tabla de nutrientes del alimento con alta, modificación y baja
function ValoresNutricionales({ alimento, alCambiar }) {
  const nutrientes = usePedido(() => api.nutrientes.listar())
  const { ejecutar, enCurso } = useAccion()
  const [editando, setEditando] = useState(null) // null: cerrado, {}: alta, valor: modificación
  const [borrando, setBorrando] = useState(null)

  const usados = alimento.nutrientes.map((valor) => valor.idNutriente)
  const disponibles = (nutrientes.datos ?? []).filter((n) => !usados.includes(n.id) || n.id === editando?.idNutriente)
  const campos = [
    {
      nombre: 'idNutriente',
      etiqueta: 'Nutriente',
      tipo: 'select',
      requerido: true,
      numerico: true,
      opciones: disponibles.map((n) => ({ valor: n.id, etiqueta: `${n.nombre} (${abreviar(n.unidadMedida)})` })),
    },
    { nombre: 'cantidad', etiqueta: `Cantidad cada ${CANTIDAD_BASE_NUTRICIONAL} ${abreviar(alimento.unidadMedida)}`, tipo: 'number', requerido: true, min: 0 },
  ]

  const guardar = async (datos) => {
    const esAlta = !editando.id
    const { ok } = await ejecutar(
      () => (esAlta ? api.alimentoNutrientes.crear({ ...datos, idAlimento: alimento.id }) : api.alimentoNutrientes.actualizar(editando.id, { ...datos, idAlimento: alimento.id })),
      esAlta ? 'Nutriente agregado' : 'Valor actualizado'
    )
    if (ok) {
      setEditando(null)
      alCambiar()
    }
  }

  const borrar = async () => {
    const { ok } = await ejecutar(() => api.alimentoNutrientes.borrar(borrando.id), 'Nutriente quitado')
    setBorrando(null)
    if (ok) alCambiar()
  }

  return (
    <Tarjeta className="tarjeta-tabla">
      <div className="tabla-barra">
        <h2 className="tarjeta-titulo">Valor nutricional cada {CANTIDAD_BASE_NUTRICIONAL} {abreviar(alimento.unidadMedida)}</h2>
        <Boton icono="mas" chico onClick={() => setEditando({})} disabled={!nutrientes.datos || disponibles.length === 0}>
          Agregar nutriente
        </Boton>
      </div>
      {alimento.nutrientes.length === 0 ? (
        <Vacio icono="nutriente" titulo="Sin valores nutricionales" texto="Agregá cuánto de cada nutriente tiene este alimento." />
      ) : (
        <div className="tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th>Nutriente</th>
                <th className="a-la-derecha">Cantidad</th>
                <th className="a-la-derecha">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {alimento.nutrientes.map((valor) => (
                <tr key={valor.id}>
                  <td>{valor.nombre}</td>
                  <td className="a-la-derecha">
                    <strong>{numero(valor.cantidad)}</strong> {abreviar(valor.unidadMedida)}
                  </td>
                  <td className="a-la-derecha">
                    <div className="acciones-fila">
                      <BotonIcono icono="editar" etiqueta={`Editar ${valor.nombre}`} onClick={() => setEditando(valor)} />
                      <BotonIcono icono="borrar" etiqueta={`Quitar ${valor.nombre}`} peligro onClick={() => setBorrando(valor)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal abierto={editando !== null} titulo={editando?.id ? `Editar ${editando.nombre}` : 'Agregar nutriente'} onCerrar={() => setEditando(null)} ancho="chico">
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
        texto={`Se va a quitar ${borrando?.nombre} del valor nutricional de ${alimento.nombre}.`}
        onConfirmar={borrar}
        onCerrar={() => setBorrando(null)}
        cargando={enCurso}
      />
    </Tarjeta>
  )
}
