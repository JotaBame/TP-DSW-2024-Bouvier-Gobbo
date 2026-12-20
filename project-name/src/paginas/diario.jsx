import { useState } from 'react'
import { api } from '../api.js'
import { CANTIDAD_INICIAL_ALIMENTO, DIAS_HISTORIAL_DIARIO, MARGEN_META_CALORIAS, MOMENTOS_DEL_DIA, PORCIONES_RECETA } from '../config.js'
import { useAccion, usePedido, useSesion } from '../hooks.js'
import { abreviar, caloriasDe, diaCorto, fechaLarga, hoy, kcal, numero, sumarDias } from '../formato.js'
import { BarraCalorias, Boton, BotonIcono, Cargando, ConfirmarBorrado, ContenidoPedido, EncabezadoPagina, Modal, Tarjeta } from '../componentes_comunes.jsx'
import { Icono } from '../iconos.jsx'
import { PedirSesion } from '../sesion.jsx'
import { SelectorAlimento } from './alimentos.jsx'

// Diario de consumo: lo que comió el usuario cada día, por momento, comparado con la meta de su objetivo
export function Diario({ fechaInicial }) {
  const { usuario, cargando } = useSesion()
  return (
    <div className="pagina">
      <EncabezadoPagina icono="diario" titulo="Mi día" subtitulo="Anotá lo que comés y mirá cuánto te falta para tu meta." />
      {cargando ? <Cargando /> : usuario ? <PanelDiario usuario={usuario} fechaInicial={fechaInicial} /> : <PedirSesion texto="El diario se guarda para cada usuario." />}
    </div>
  )
}

// texto corto del día elegido: 'Hoy', 'Ayer' o el día de la semana con la fecha
function nombreDelDia(fecha) {
  if (fecha === hoy()) return 'Hoy'
  if (fecha === sumarDias(hoy(), -1)) return 'Ayer'
  return fechaLarga(fecha)
}

// las fechas 'AAAA-MM-DD' se pueden comparar como texto
const masTarde = (a, b) => (a > b ? a : b)
const menosTarde = (a, b) => (a < b ? a : b)

function PanelDiario({ usuario, fechaInicial }) {
  const [fecha, setFecha] = useState(() => (fechaInicial && fechaInicial <= hoy() ? fechaInicial : hoy()))
  // último día del gráfico del historial: se queda quieto mientras el día elegido esté dentro de la ventana
  const [finHistorial, setFinHistorial] = useState(() => masTarde(hoy(), fecha))
  const dia = usePedido(() => api.consumos.dia(usuario.id, fecha), `${usuario.id}-${fecha}`)
  const historial = usePedido(() => api.consumos.historial(usuario.id, finHistorial, DIAS_HISTORIAL_DIARIO), `${usuario.id}-${finHistorial}`)

  const elegirFecha = (nueva) => {
    setFecha(nueva)
    const inicioHistorial = sumarDias(finHistorial, -(DIAS_HISTORIAL_DIARIO - 1))
    // si el día queda afuera del gráfico, la ventana se corre para que ese día sea el primero (sin pasar de hoy)
    if (nueva > finHistorial || nueva < inicioHistorial) setFinHistorial(menosTarde(hoy(), sumarDias(nueva, DIAS_HISTORIAL_DIARIO - 1)))
  }
  const { ejecutar, enCurso } = useAccion()
  const [editando, setEditando] = useState(null) // null: cerrado, { momento }: alta, registro: modificación
  const [borrando, setBorrando] = useState(null)

  const recargar = () => {
    dia.recargar()
    historial.recargar()
  }

  const guardar = async (datos) => {
    const esAlta = !editando.id
    const cuerpo = { ...datos, idUsuario: usuario.id, fecha }
    const { ok } = await ejecutar(
      () => (esAlta ? api.consumos.crear(cuerpo) : api.consumos.actualizar(editando.id, cuerpo)),
      esAlta ? `Anotado en ${datos.momento.toLowerCase()}` : 'Registro actualizado'
    )
    if (ok) {
      setEditando(null)
      recargar()
    }
  }

  const borrar = async () => {
    const { ok } = await ejecutar(() => api.consumos.borrar(borrando.id), 'Registro borrado')
    setBorrando(null)
    if (ok) recargar()
  }

  return (
    <>
      <NavegadorFechas fecha={fecha} onCambio={elegirFecha} />

      <div className="dos-columnas dos-columnas-ancha">
        <div className={`columna ${dia.cargando ? 'actualizando' : ''}`}>
          <ContenidoPedido pedido={dia}>
            {(resumen) =>
              resumen.momentos.map((grupo) => (
                <TarjetaMomento
                  key={grupo.momento}
                  grupo={grupo}
                  onAgregar={() => setEditando({ momento: grupo.momento })}
                  onEditar={setEditando}
                  onBorrar={setBorrando}
                />
              ))
            }
          </ContenidoPedido>
        </div>

        <div className="columna columna-fija">
          {dia.datos && <TarjetaMeta resumen={dia.datos} />}
          <Historial pedido={historial} fechaElegida={fecha} onElegir={elegirFecha} />
        </div>
      </div>

      <Modal abierto={editando !== null} titulo={editando?.id ? `Editar ${editando.nombre}` : `Agregar a ${editando?.momento?.toLowerCase() ?? ''}`} onCerrar={() => setEditando(null)}>
        {editando && <FormularioConsumo key={editando.id ?? editando.momento} inicial={editando} onEnviar={guardar} onCancelar={() => setEditando(null)} enviando={enCurso} />}
      </Modal>
      <ConfirmarBorrado
        abierto={borrando !== null}
        texto={`Se va a quitar ${borrando?.nombre} de ${borrando?.momento?.toLowerCase()}.`}
        onConfirmar={borrar}
        onCerrar={() => setBorrando(null)}
        cargando={enCurso}
      />
    </>
  )
}

// ---------- elegir el día ----------

function NavegadorFechas({ fecha, onCambio }) {
  const esHoy = fecha >= hoy()
  return (
    <div className="navegador-fechas">
      <BotonIcono icono="anterior" etiqueta="Día anterior" onClick={() => onCambio(sumarDias(fecha, -1))} />
      <label className="navegador-fechas-centro">
        <span className="navegador-fechas-nombre">{nombreDelDia(fecha)}</span>
        <input type="date" aria-label="Elegir día" value={fecha} max={hoy()} onChange={(e) => e.target.value && onCambio(e.target.value)} />
      </label>
      <BotonIcono icono="siguiente" etiqueta="Día siguiente" disabled={esHoy} onClick={() => onCambio(sumarDias(fecha, 1))} />
      {!esHoy && (
        <Boton variante="secundario" chico onClick={() => onCambio(hoy())}>
          Volver a hoy
        </Boton>
      )}
    </div>
  )
}

// ---------- registros de un momento del día ----------

// texto de la cantidad: '200 g' para un alimento, '1 receta' o '½ receta' para una receta
function textoCantidad(registro) {
  if (registro.idReceta === null) return `${numero(registro.cantidad)} ${abreviar(registro.unidadMedida)}`
  return `${numero(registro.cantidad)} ${registro.cantidad === 1 ? 'receta' : 'recetas'}`
}

function TarjetaMomento({ grupo, onAgregar, onEditar, onBorrar }) {
  const icono = MOMENTOS_DEL_DIA.find((m) => m.nombre === grupo.momento)?.icono ?? 'alimento'
  return (
    <Tarjeta className="tarjeta-momento">
      <div className="tarjeta-momento-encabezado">
        <span className="acceso-icono">
          <Icono nombre={icono} tamano={20} />
        </span>
        <h2 className="tarjeta-momento-titulo">{grupo.momento}</h2>
        {grupo.calorias > 0 && <strong className="tarjeta-momento-kcal">{kcal(grupo.calorias)}</strong>}
        <Boton variante="secundario" icono="mas" chico onClick={onAgregar}>
          Agregar
        </Boton>
      </div>
      {grupo.registros.length === 0 ? (
        <p className="texto-suave chico tarjeta-momento-vacia">Todavía no anotaste nada.</p>
      ) : (
        <ul className="lista-registros">
          {grupo.registros.map((registro) => (
            <li key={registro.id}>
              <span className={`registro-tipo ${registro.idReceta !== null ? 'registro-receta' : ''}`}>
                <Icono nombre={registro.idReceta !== null ? 'receta' : 'alimento'} tamano={16} />
              </span>
              <span className="registro-texto">
                <a className="enlace-suave" href={registro.idReceta !== null ? `#/recetas/${registro.idReceta}` : `#/alimentos/${registro.idAlimento}`}>
                  {registro.nombre}
                </a>
                <small>
                  {registro.marca ? `${registro.marca} · ` : ''}
                  {textoCantidad(registro)}
                </small>
              </span>
              <strong className="registro-kcal">{kcal(registro.calorias)}</strong>
              <span className="acciones-fila">
                <BotonIcono icono="editar" etiqueta={`Editar ${registro.nombre}`} onClick={() => onEditar(registro)} />
                <BotonIcono icono="borrar" etiqueta={`Quitar ${registro.nombre}`} peligro onClick={() => onBorrar(registro)} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </Tarjeta>
  )
}

// ---------- meta del día ----------

// anillo que se llena con las calorías del día; si se pasa de la meta, el exceso se dibuja en otro color
function AnilloMeta({ consumidas, meta }) {
  const RADIO = 42
  const CIRCUNFERENCIA = 2 * Math.PI * RADIO
  const proporcion = meta ? consumidas / meta : 0
  const largo = Math.min(proporcion, 1) * CIRCUNFERENCIA
  const exceso = Math.min(Math.max(proporcion - 1, 0), 1) * CIRCUNFERENCIA
  return (
    <svg viewBox="0 0 100 100" className="anillo-meta" role="img" aria-label={`${Math.round(proporcion * 100)} % de la meta`}>
      <circle cx="50" cy="50" r={RADIO} className="anillo-meta-fondo" />
      <circle cx="50" cy="50" r={RADIO} className="anillo-meta-relleno" strokeDasharray={`${largo} ${CIRCUNFERENCIA}`} />
      {exceso > 0 && <circle cx="50" cy="50" r={RADIO} className="anillo-meta-exceso" strokeDasharray={`${exceso} ${CIRCUNFERENCIA}`} />}
      <text x="50" y="47" className="anillo-meta-valor">
        {Math.round(consumidas)}
      </text>
      <text x="50" y="61" className="anillo-meta-unidad">
        {meta ? `de ${Math.round(meta)} kcal` : 'kcal'}
      </text>
    </svg>
  )
}

function TarjetaMeta({ resumen }) {
  const { consumidas, metaCalorias, restantes, origenMeta, objetivo } = resumen
  const repartoPorMomento = resumen.momentos.filter((m) => m.calorias > 0).map((m) => ({ nombre: m.momento, calorias: m.calorias }))

  return (
    <Tarjeta className="tarjeta-meta">
      <span className="sobretitulo">Calorías del día</span>
      <div className="tarjeta-meta-cuerpo">
        <AnilloMeta consumidas={consumidas} meta={metaCalorias} />
        <div className="tarjeta-meta-texto">
          {metaCalorias === null ? (
            <>
              <strong>Sin meta para este día</strong>
              <span className="texto-suave chico">Elegí un objetivo que incluya esta fecha para comparar con una meta.</span>
              <a href="#/objetivos" className="enlace chico">
                Ir a Mi objetivo
              </a>
            </>
          ) : restantes >= 0 ? (
            <>
              <strong className="numero-mediano">{kcal(restantes)}</strong>
              <span className="texto-suave chico">te quedan para llegar a tu meta</span>
            </>
          ) : (
            <>
              <strong className="numero-mediano texto-aviso">{kcal(-restantes)}</strong>
              <span className="texto-suave chico">por encima de tu meta</span>
            </>
          )}
        </div>
      </div>
      {objetivo && (
        <p className="texto-suave chico tarjeta-meta-origen">
          <Icono nombre="objetivo" tamano={14} /> {objetivo.tipo}:{' '}
          {origenMeta === 'objetivo' ? 'meta elegida en tu objetivo.' : 'meta estimada con tu peso. Podés poner la tuya en Mi objetivo.'}
        </p>
      )}
      {repartoPorMomento.length > 0 && (
        <>
          <BarraCalorias items={repartoPorMomento} />
          <ul className="lista-resumen">
            {repartoPorMomento.map((item) => (
              <li key={item.nombre}>
                <span>{item.nombre}</span>
                <strong>{kcal(item.calorias)}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </Tarjeta>
  )
}

// ---------- historial de los últimos días ----------

// tono de la barra de un día según cuánto se acercó a la meta
function tonoDelDia(dia) {
  if (dia.registros === 0) return 'vacio'
  if (dia.metaCalorias === null) return 'sin-meta'
  const diferencia = (dia.calorias - dia.metaCalorias) / dia.metaCalorias
  if (Math.abs(diferencia) <= MARGEN_META_CALORIAS) return 'en-meta'
  return diferencia > 0 ? 'por-encima' : 'por-debajo'
}

const LEYENDA_HISTORIAL = [
  { tono: 'en-meta', texto: 'En la meta' },
  { tono: 'por-debajo', texto: 'Por debajo' },
  { tono: 'por-encima', texto: 'Por encima' },
]

function Historial({ pedido, fechaElegida, onElegir }) {
  return (
    <Tarjeta className="tarjeta-historial">
      <h2 className="tarjeta-titulo">Últimos {DIAS_HISTORIAL_DIARIO} días</h2>
      <ContenidoPedido pedido={pedido}>
        {(dias) => {
          // la escala del gráfico es la mayor entre las calorías y las metas, para que la línea de la meta siempre entre
          const maximo = Math.max(1, ...dias.map((d) => Math.max(d.calorias, d.metaCalorias ?? 0)))
          return (
            <>
              <div className="historial" role="list">
                {dias.map((dia) => (
                  <button
                    key={dia.fecha}
                    type="button"
                    role="listitem"
                    className={`historial-dia ${dia.fecha === fechaElegida ? 'elegido' : ''}`}
                    onClick={() => onElegir(dia.fecha)}
                    title={`${fechaLarga(dia.fecha)}: ${kcal(dia.calorias)}${dia.metaCalorias ? ` de ${kcal(dia.metaCalorias)}` : ''}`}
                  >
                    <span className="historial-columna">
                      {dia.metaCalorias !== null && <span className="historial-meta" style={{ bottom: `${(dia.metaCalorias / maximo) * 100}%` }} />}
                      <span className={`historial-barra historial-${tonoDelDia(dia)}`} style={{ height: `${(dia.calorias / maximo) * 100}%` }} />
                    </span>
                    <span className="historial-etiqueta">{diaCorto(dia.fecha)}</span>
                  </button>
                ))}
              </div>
              <div className="historial-leyenda">
                {LEYENDA_HISTORIAL.map((item) => (
                  <span key={item.tono}>
                    <span className={`punto historial-${item.tono}`} /> {item.texto}
                  </span>
                ))}
                <span>
                  <span className="linea-meta" /> Meta
                </span>
              </div>
            </>
          )
        }}
      </ContenidoPedido>
    </Tarjeta>
  )
}

// ---------- agregar o editar un registro ----------

const TIPOS_REGISTRO = [
  { clave: 'alimento', titulo: 'Alimento', icono: 'alimento' },
  { clave: 'receta', titulo: 'Receta', icono: 'receta' },
]

function FormularioConsumo({ inicial, onEnviar, onCancelar, enviando }) {
  const alimentos = usePedido(() => api.alimentos.listar())
  const recetas = usePedido(() => api.recetas.listar())
  const [tipo, setTipo] = useState(inicial.idReceta ? 'receta' : 'alimento')
  const [idAlimento, setIdAlimento] = useState(inicial.idAlimento ? String(inicial.idAlimento) : '')
  const [idReceta, setIdReceta] = useState(inicial.idReceta ? String(inicial.idReceta) : '')
  const [cantidadAlimento, setCantidadAlimento] = useState(String(inicial.idAlimento ? inicial.cantidad : CANTIDAD_INICIAL_ALIMENTO))
  const [cantidadReceta, setCantidadReceta] = useState(String(inicial.idReceta ? inicial.cantidad : 1))
  const [momento, setMomento] = useState(inicial.momento ?? MOMENTOS_DEL_DIA[0].nombre)
  const [error, setError] = useState('')

  const esReceta = tipo === 'receta'
  const cantidad = esReceta ? cantidadReceta : cantidadAlimento
  const alimento = alimentos.datos?.find((a) => String(a.id) === idAlimento)
  const receta = recetas.datos?.find((r) => String(r.id) === idReceta)
  const vistaPrevia = esReceta ? (receta?.caloriasTotales ?? 0) * (Number(cantidad) || 0) : caloriasDe(alimento, cantidad)

  // cada cambio borra el mensaje de error anterior
  const elegirAlimento = (valor) => {
    setIdAlimento(valor)
    setError('')
  }
  const elegirReceta = (valor) => {
    setIdReceta(valor)
    setError('')
  }
  const cambiarCantidad = (valor) => {
    if (esReceta) setCantidadReceta(valor)
    else setCantidadAlimento(valor)
    setError('')
  }

  const enviar = (evento) => {
    evento.preventDefault()
    if (esReceta ? !idReceta : !idAlimento) return setError(esReceta ? 'Elegí una receta' : 'Elegí un alimento')
    if (!(Number(cantidad) > 0)) return setError('La cantidad tiene que ser mayor a 0')
    onEnviar({
      momento,
      idAlimento: esReceta ? null : Number(idAlimento),
      idReceta: esReceta ? Number(idReceta) : null,
      cantidad: Number(cantidad),
    })
  }

  return (
    <form className="formulario" onSubmit={enviar} noValidate>
      <div className="selector-segmentado selector-segmentado-ancho" role="group" aria-label="Qué comiste">
        {TIPOS_REGISTRO.map((opcion) => (
          <button
            key={opcion.clave}
            type="button"
            className={tipo === opcion.clave ? 'activo' : ''}
            onClick={() => {
              setTipo(opcion.clave)
              setError('')
            }}
          >
            <Icono nombre={opcion.icono} tamano={16} /> {opcion.titulo}
          </button>
        ))}
      </div>

      <div className="formulario-grilla formulario-consumo">
        <label className="campo campo-completo">
          <span className="campo-etiqueta">{esReceta ? 'Receta' : 'Alimento'}</span>
          {esReceta ? (
            <ContenidoPedido pedido={recetas} vacio={<span className="texto-suave chico">Todavía no hay recetas publicadas.</span>}>
              {(lista) => (
                <select className="selector-alimento" value={idReceta} onChange={(e) => elegirReceta(e.target.value)}>
                  <option value="" disabled>
                    Elegí una receta
                  </option>
                  {lista.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nombre} ({kcal(r.caloriasTotales)})
                    </option>
                  ))}
                </select>
              )}
            </ContenidoPedido>
          ) : (
            <ContenidoPedido pedido={alimentos} vacio={<span className="texto-suave chico">Todavía no hay alimentos cargados.</span>}>
              {(lista) => <SelectorAlimento alimentos={lista} valor={idAlimento} onCambio={elegirAlimento} />}
            </ContenidoPedido>
          )}
        </label>

        <label className="campo campo-medio">
          <span className="campo-etiqueta">{esReceta ? 'Cuántas recetas' : 'Cantidad'}</span>
          <span className="campo-control">
            <input
              type="number"
              min="0"
              step="any"
              value={cantidad}
              onChange={(e) => cambiarCantidad(e.target.value)}
            />
            <span className="campo-sufijo">{esReceta ? 'recetas' : alimento ? abreviar(alimento.unidadMedida) : 'g'}</span>
          </span>
          {esReceta && (
            <span className="fila-porciones">
              {PORCIONES_RECETA.map((porcion) => (
                <button key={porcion} type="button" className={Number(cantidadReceta) === porcion ? 'activo' : ''} onClick={() => cambiarCantidad(String(porcion))}>
                  {numero(porcion)}
                </button>
              ))}
            </span>
          )}
        </label>

        <label className="campo campo-medio">
          <span className="campo-etiqueta">Momento del día</span>
          <span className="campo-control">
            <select value={momento} onChange={(e) => setMomento(e.target.value)}>
              {MOMENTOS_DEL_DIA.map((m) => (
                <option key={m.nombre} value={m.nombre}>
                  {m.nombre}
                </option>
              ))}
            </select>
          </span>
        </label>
      </div>

      <div className="vista-previa-consumo">
        <Icono nombre="fuego" tamano={20} />
        <span>Suma</span>
        <strong>{kcal(vistaPrevia)}</strong>
      </div>
      {error && <p className="campo-error">{error}</p>}

      <div className="acciones-formulario">
        <Boton variante="fantasma" onClick={onCancelar}>
          Cancelar
        </Boton>
        <Boton type="submit" icono="check" cargando={enviando}>
          {inicial.id ? 'Guardar cambios' : 'Anotar'}
        </Boton>
      </div>
    </form>
  )
}

// se exporta para la portada: un resumen chico del día de hoy
export function ResumenDeHoy({ usuario }) {
  const dia = usePedido(() => api.consumos.dia(usuario.id, hoy()), usuario.id)
  if (!dia.datos) return null
  const { consumidas, metaCalorias } = dia.datos
  return (
    <a href="#/diario" className="tarjeta tarjeta-enlace resumen-hoy">
      <AnilloMeta consumidas={consumidas} meta={metaCalorias} />
      <span className="resumen-hoy-texto">
        <span className="sobretitulo">Tu día</span>
        <strong>{metaCalorias ? `${kcal(consumidas)} de ${kcal(metaCalorias)}` : kcal(consumidas)}</strong>
        <span className="texto-suave chico">Tocá para anotar lo que comiste.</span>
      </span>
      <Icono nombre="siguiente" />
    </a>
  )
}

