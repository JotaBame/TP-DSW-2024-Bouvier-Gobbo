import { useEffect, useId, useRef, useState } from 'react'
import { Icono } from './iconos.jsx'
import { useAccion, usePedido } from './hooks.js'
import { iniciales, kcal, numero, tonoDesdeTexto } from './formato.js'
import { MACRONUTRIENTES } from './config.js'

// ---------- botones, etiquetas y tarjetas ----------

// variante: 'primario' | 'secundario' | 'fantasma' | 'peligro'
export function Boton({ variante = 'primario', icono, cargando = false, chico = false, children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`boton boton-${variante} ${chico ? 'boton-chico' : ''} ${className}`}
      disabled={cargando || props.disabled}
      {...props}
    >
      {cargando ? <span className="girador" aria-hidden="true" /> : icono && <Icono nombre={icono} />}
      {children && <span>{children}</span>}
    </button>
  )
}

// botón cuadrado solo con ícono (editar, borrar...), con el texto como ayuda para lectores de pantalla
export function BotonIcono({ icono, etiqueta, peligro = false, ...props }) {
  return (
    <button type="button" className={`boton-icono ${peligro ? 'boton-icono-peligro' : ''}`} title={etiqueta} aria-label={etiqueta} {...props}>
      <Icono nombre={icono} />
    </button>
  )
}

// tono: 'neutro' | 'marca' | 'exito' | 'aviso' | 'peligro' | 'info'
export function Insignia({ tono = 'neutro', icono, children }) {
  return (
    <span className={`insignia insignia-${tono}`}>
      {icono && <Icono nombre={icono} tamano={14} />}
      {children}
    </span>
  )
}

export function Tarjeta({ children, className = '', ...props }) {
  return (
    <div className={`tarjeta ${className}`} {...props}>
      {children}
    </div>
  )
}

export function EncabezadoPagina({ icono, titulo, subtitulo, acciones, onVolver }) {
  return (
    <header className="encabezado-pagina">
      <div className="encabezado-pagina-texto">
        {onVolver && (
          <button type="button" className="enlace-volver" onClick={onVolver}>
            <Icono nombre="volver" tamano={16} /> Volver
          </button>
        )}
        <h1 className="titulo">
          {icono && (
            <span className="titulo-icono">
              <Icono nombre={icono} tamano={22} />
            </span>
          )}
          {titulo}
        </h1>
        {subtitulo && <p className="subtitulo">{subtitulo}</p>}
      </div>
      {acciones && <div className="encabezado-pagina-acciones">{acciones}</div>}
    </header>
  )
}

export function Avatar({ nombre, grande = false }) {
  return (
    <span className={`avatar ${grande ? 'avatar-grande' : ''}`} style={{ '--tono': tonoDesdeTexto(nombre) }} aria-hidden="true">
      {iniciales(nombre)}
    </span>
  )
}

// foto del alimento (si tiene una URL en 'presentacion') o un recuadro de color con sus iniciales
export function ImagenAlimento({ alimento, className = '' }) {
  const [fallo, setFallo] = useState(false)
  if (alimento.presentacion && !fallo) {
    return <img className={`imagen-alimento ${className}`} src={alimento.presentacion} alt={alimento.nombre} onError={() => setFallo(true)} />
  }
  return (
    <div className={`imagen-alimento imagen-alimento-vacia ${className}`} style={{ '--tono': tonoDesdeTexto(alimento.nombre) }} aria-hidden="true">
      {iniciales(alimento.nombre)}
    </div>
  )
}

// ---------- estados de carga ----------

export function Cargando({ texto = 'Cargando…' }) {
  return (
    <div className="estado estado-cargando">
      <span className="girador girador-grande" aria-hidden="true" />
      <span>{texto}</span>
    </div>
  )
}

export function MensajeError({ error, onReintentar }) {
  return (
    <div className="estado estado-error" role="alert">
      <Icono nombre="alerta" tamano={28} />
      <strong>No pudimos cargar los datos</strong>
      <span>{error?.message}</span>
      {onReintentar && (
        <Boton variante="secundario" chico onClick={onReintentar}>
          Reintentar
        </Boton>
      )}
    </div>
  )
}

export function Vacio({ icono = 'info', titulo, texto, accion }) {
  return (
    <div className="estado estado-vacio">
      <span className="estado-vacio-icono">
        <Icono nombre={icono} tamano={28} />
      </span>
      <strong>{titulo}</strong>
      {texto && <span>{texto}</span>}
      {accion}
    </div>
  )
}

// muestra el contenido de un pedido de usePedido, o su estado de carga / error / vacío
export function ContenidoPedido({ pedido, vacio, esVacio = (datos) => Array.isArray(datos) && datos.length === 0, children }) {
  if (pedido.error) return <MensajeError error={pedido.error} onReintentar={pedido.recargar} />
  if (pedido.datos === undefined) return <Cargando />
  if (vacio && esVacio(pedido.datos)) return vacio
  return children(pedido.datos)
}

// ---------- ventanas ----------

export function Modal({ abierto, titulo, onCerrar, children, ancho = 'normal' }) {
  const panel = useRef(null)
  const idTitulo = useId()

  useEffect(() => {
    if (!abierto) return
    const alPresionar = (evento) => evento.key === 'Escape' && onCerrar()
    document.addEventListener('keydown', alPresionar)
    document.body.classList.add('sin-scroll')
    // lleva el foco al primer campo de la ventana
    panel.current?.querySelector('input, select, textarea, button:not(.modal-cerrar)')?.focus()
    return () => {
      document.removeEventListener('keydown', alPresionar)
      document.body.classList.remove('sin-scroll')
    }
  }, [abierto, onCerrar])

  if (!abierto) return null
  return (
    <div className="modal-fondo" onMouseDown={(evento) => evento.target === evento.currentTarget && onCerrar()}>
      <div className={`modal modal-${ancho}`} role="dialog" aria-modal="true" aria-labelledby={idTitulo} ref={panel}>
        <div className="modal-encabezado">
          <h2 id={idTitulo}>{titulo}</h2>
          <button type="button" className="modal-cerrar" onClick={onCerrar} aria-label="Cerrar">
            <Icono nombre="cerrar" />
          </button>
        </div>
        <div className="modal-cuerpo">{children}</div>
      </div>
    </div>
  )
}

export function ConfirmarBorrado({ abierto, texto, onConfirmar, onCerrar, cargando }) {
  return (
    <Modal abierto={abierto} titulo="¿Confirmás el borrado?" onCerrar={onCerrar} ancho="chico">
      <p className="texto-confirmar">{texto}</p>
      <div className="acciones-formulario">
        <Boton variante="fantasma" onClick={onCerrar}>
          Cancelar
        </Boton>
        <Boton variante="peligro" icono="borrar" cargando={cargando} onClick={onConfirmar}>
          Borrar
        </Boton>
      </div>
    </Modal>
  )
}

// ---------- formularios ----------

export function Campo({ etiqueta, ayuda, error, sufijo, ancho = 'completo', children }) {
  return (
    <label className={`campo campo-${ancho} ${error ? 'campo-con-error' : ''}`}>
      <span className="campo-etiqueta">{etiqueta}</span>
      <span className="campo-control">
        {children}
        {sufijo && <span className="campo-sufijo">{sufijo}</span>}
      </span>
      {error ? <span className="campo-error">{error}</span> : ayuda && <span className="campo-ayuda">{ayuda}</span>}
    </label>
  )
}

const normalizarOpcion = (opcion) => (typeof opcion === 'object' ? opcion : { valor: opcion, etiqueta: opcion })

// control de un campo descrito por un objeto (ver FormularioEntidad)
export function ControlCampo({ campo, valor, onCambio }) {
  const comunes = {
    name: campo.nombre,
    value: valor ?? '',
    onChange: (evento) => onCambio(campo.nombre, evento.target.value),
    required: campo.requerido,
    placeholder: campo.placeholder,
    maxLength: campo.largoMaximo,
  }
  if (campo.tipo === 'select') {
    const opciones = campo.opciones.map(normalizarOpcion)
    // si el dato guardado no es una de las opciones (ej: un tipo de usuario viejo), se muestra igual para no perderlo
    const valorGuardado = valor ?? ''
    if (valorGuardado !== '' && !opciones.some((opcion) => String(opcion.valor) === String(valorGuardado))) {
      opciones.push({ valor: valorGuardado, etiqueta: valorGuardado })
    }
    return (
      <select {...comunes}>
        <option value="" disabled>
          Elegí una opción
        </option>
        {opciones.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>
            {opcion.etiqueta}
          </option>
        ))}
      </select>
    )
  }
  if (campo.tipo === 'textarea') return <textarea rows={campo.filas ?? 4} {...comunes} />
  return <input type={campo.tipo ?? 'text'} min={campo.min} max={campo.max} step={campo.paso ?? 'any'} {...comunes} />
}

// valida los campos y devuelve { nombreCampo: 'mensaje' } con los errores encontrados
function validar(campos, valores) {
  const errores = {}
  campos.forEach((campo) => {
    const valor = String(valores[campo.nombre] ?? '').trim()
    if (campo.requerido && valor === '') errores[campo.nombre] = 'Este dato es obligatorio'
    else if (campo.tipo === 'number' && valor !== '') {
      const numero = Number(valor)
      if (!Number.isFinite(numero)) errores[campo.nombre] = 'Tiene que ser un número'
      else if (campo.min !== undefined && numero < campo.min) errores[campo.nombre] = `Tiene que ser como mínimo ${campo.min}`
      else if (campo.max !== undefined && numero > campo.max) errores[campo.nombre] = `Tiene que ser como máximo ${campo.max}`
    } else if (campo.tipo === 'email' && valor !== '' && !/^\S+@\S+\.\S+$/.test(valor)) errores[campo.nombre] = 'El email no es válido'
  })
  return errores
}

// pasa los textos del formulario a los tipos que espera la API (números, null en opcionales vacíos)
function convertir(campos, valores) {
  return Object.fromEntries(
    campos.map((campo) => {
      const valor = String(valores[campo.nombre] ?? '').trim()
      if (valor === '') return [campo.nombre, null]
      if (campo.tipo === 'number' || campo.numerico) return [campo.nombre, Number(valor)]
      return [campo.nombre, valor]
    })
  )
}

const valoresIniciales = (campos, inicial = {}) =>
  Object.fromEntries(campos.map((campo) => [campo.nombre, inicial[campo.nombre] ?? campo.porDefecto ?? '']))

// Formulario armado a partir de una lista de campos:
// { nombre, etiqueta, tipo: 'text'|'number'|'email'|'date'|'url'|'select'|'textarea', requerido, min, max, paso,
//   opciones, ayuda, sufijo, placeholder, ancho: 'completo'|'medio', porDefecto, numerico (select con valores numéricos), largoMaximo, filas (textarea) }
// onEnviar recibe los datos convertidos y devuelve true si salió bien
export function FormularioEntidad({ campos, inicial, onEnviar, onCancelar, textoBoton = 'Guardar', children }) {
  const [valores, setValores] = useState(() => valoresIniciales(campos, inicial))
  const [errores, setErrores] = useState({})
  const [enviando, setEnviando] = useState(false)

  const cambiar = (nombre, valor) => {
    setValores((anteriores) => ({ ...anteriores, [nombre]: valor }))
    setErrores((anteriores) => {
      const resto = { ...anteriores }
      delete resto[nombre]
      return resto
    })
  }

  const enviar = async (evento) => {
    evento.preventDefault()
    const encontrados = validar(campos, valores)
    setErrores(encontrados)
    if (Object.keys(encontrados).length > 0) return
    setEnviando(true)
    await onEnviar(convertir(campos, valores))
    setEnviando(false)
  }

  return (
    <form className="formulario" onSubmit={enviar} noValidate>
      <div className="formulario-grilla">
        {campos.map((campo) => (
          <Campo key={campo.nombre} etiqueta={campo.etiqueta} ayuda={campo.ayuda} error={errores[campo.nombre]} sufijo={campo.sufijo} ancho={campo.ancho}>
            <ControlCampo campo={campo} valor={valores[campo.nombre]} onCambio={cambiar} />
          </Campo>
        ))}
      </div>
      {children}
      <div className="acciones-formulario">
        {onCancelar && (
          <Boton variante="fantasma" onClick={onCancelar}>
            Cancelar
          </Boton>
        )}
        <Boton type="submit" icono="check" cargando={enviando}>
          {textoBoton}
        </Boton>
      </div>
    </form>
  )
}

// ---------- CRUD genérico en tabla ----------

// Tabla con alta, modificación y baja para las entidades simples.
// columnas: [{ titulo, campo, render(fila), alinear: 'derecha' }]
// campos: los del FormularioEntidad; filtros: se mandan al listar; nombre: 'nutriente', 'usuario'...
export function CrudTabla({ recurso, columnas, campos, nombre, genero = 'o', filtros = {}, vacio, prepararDatos = (datos) => datos, alCambiar, accionesExtra }) {
  const pedido = usePedido(() => recurso.listar(filtros), JSON.stringify(filtros))
  const { ejecutar, enCurso } = useAccion()
  const [editando, setEditando] = useState(null) // null: cerrado, {}: alta, fila: modificación
  const [borrando, setBorrando] = useState(null)

  const terminar = () => {
    pedido.recargar()
    alCambiar?.()
  }

  const guardar = async (datos) => {
    const esAlta = !editando.id
    const { ok } = await ejecutar(
      () => (esAlta ? recurso.crear(prepararDatos(datos)) : recurso.actualizar(editando.id, prepararDatos(datos))),
      esAlta ? `${capitalizar(nombre)} cread${genero}` : `${capitalizar(nombre)} actualizad${genero}`
    )
    if (ok) {
      setEditando(null)
      terminar()
    }
  }

  const borrar = async () => {
    const { ok } = await ejecutar(() => recurso.borrar(borrando.id), `${capitalizar(nombre)} borrad${genero}`)
    setBorrando(null)
    if (ok) terminar()
  }

  return (
    <Tarjeta className="tarjeta-tabla">
      <div className="tabla-barra">
        <span className="tabla-contador">{pedido.datos ? `${pedido.datos.length} en total` : ' '}</span>
        <Boton icono="mas" chico onClick={() => setEditando({})}>
          Agregar {nombre}
        </Boton>
      </div>
      <ContenidoPedido pedido={pedido} vacio={vacio}>
        {(filas) => (
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  {columnas.map((columna) => (
                    <th key={columna.titulo} className={columna.alinear === 'derecha' ? 'a-la-derecha' : ''}>
                      {columna.titulo}
                    </th>
                  ))}
                  <th className="a-la-derecha">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filas.map((fila) => (
                  <tr key={fila.id}>
                    {columnas.map((columna) => (
                      <td key={columna.titulo} className={columna.alinear === 'derecha' ? 'a-la-derecha' : ''}>
                        {columna.render ? columna.render(fila) : fila[columna.campo]}
                      </td>
                    ))}
                    <td className="a-la-derecha">
                      <div className="acciones-fila">
                        {accionesExtra?.(fila)}
                        <BotonIcono icono="editar" etiqueta={`Editar ${nombre}`} onClick={() => setEditando(fila)} />
                        <BotonIcono icono="borrar" etiqueta={`Borrar ${nombre}`} peligro onClick={() => setBorrando(fila)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ContenidoPedido>

      <Modal abierto={editando !== null} titulo={editando?.id ? `Editar ${nombre}` : `Agregar ${nombre}`} onCerrar={() => setEditando(null)}>
        {editando && (
          <FormularioEntidad
            key={editando.id ?? 'nuevo'}
            campos={campos}
            inicial={editando}
            onEnviar={guardar}
            onCancelar={() => setEditando(null)}
            textoBoton={editando.id ? 'Guardar cambios' : `Agregar ${nombre}`}
          />
        )}
      </Modal>
      <ConfirmarBorrado
        abierto={borrando !== null}
        texto={`Se va a borrar ${borrando?.nombre ?? `este ${nombre}`}. Esta acción no se puede deshacer.`}
        onConfirmar={borrar}
        onCerrar={() => setBorrando(null)}
        cargando={enCurso}
      />
    </Tarjeta>
  )
}

const capitalizar = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1)

// ---------- gráficos ----------

// anillo con el reparto de macronutrientes (proteínas, carbohidratos y grasas) cada 100 g
export function GraficoMacros({ nutrientes = [], calorias }) {
  const RADIO = 42
  const CIRCUNFERENCIA = 2 * Math.PI * RADIO
  const macros = MACRONUTRIENTES.map((macro) => ({
    ...macro,
    cantidad: nutrientes.find((n) => n.nombre === macro.nombre)?.cantidad ?? 0,
  }))
  const total = macros.reduce((suma, macro) => suma + macro.cantidad, 0)

  let recorrido = 0
  return (
    <div className="grafico-macros">
      <svg viewBox="0 0 100 100" className="grafico-macros-anillo" role="img" aria-label="Reparto de macronutrientes">
        <circle cx="50" cy="50" r={RADIO} className="grafico-macros-fondo" />
        {total > 0 &&
          macros.map((macro) => {
            const largo = (macro.cantidad / total) * CIRCUNFERENCIA
            const segmento = (
              <circle
                key={macro.nombre}
                cx="50"
                cy="50"
                r={RADIO}
                stroke={macro.color}
                strokeDasharray={`${largo} ${CIRCUNFERENCIA - largo}`}
                strokeDashoffset={-recorrido}
                className="grafico-macros-segmento"
              />
            )
            recorrido += largo
            return segmento
          })}
        <text x="50" y="48" className="grafico-macros-valor">
          {Math.round(calorias ?? 0)}
        </text>
        <text x="50" y="62" className="grafico-macros-unidad">
          kcal
        </text>
      </svg>
      <ul className="grafico-macros-leyenda">
        {macros.map((macro) => (
          <li key={macro.nombre}>
            <span className="punto" style={{ background: macro.color }} />
            <span>{macro.nombre}</span>
            <strong>{numero(macro.cantidad)} g</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}

// barra apilada con cuánto aporta cada ítem al total de calorías
export function BarraCalorias({ items }) {
  const total = items.reduce((suma, item) => suma + item.calorias, 0)
  if (total <= 0) return null
  return (
    <div className="barra-calorias" role="img" aria-label="Aporte de calorías de cada alimento">
      {items.map((item, indice) => (
        <span
          key={`${item.nombre}-${indice}`}
          className="barra-calorias-parte"
          style={{ flexGrow: item.calorias, '--tono': tonoDesdeTexto(item.nombre) }}
          title={`${item.nombre}: ${kcal(item.calorias)}`}
        />
      ))}
    </div>
  )
}
