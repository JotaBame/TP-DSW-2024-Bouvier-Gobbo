import { useState } from 'react'
import { api } from '../api.js'
import { DURACION_OBJETIVO_SUGERIDA_DIAS, LIMITES_USUARIO, TIPOS_OBJETIVO } from '../config.js'
import { useAccion, useAvisos, usePedido, useSesion } from '../hooks.js'
import { calcularImc, diasHasta, estimarCaloriasDiarias, fecha, hoy, kcal, numero, sumarDias } from '../formato.js'
import { Avatar, Boton, BotonIcono, Cargando, ConfirmarBorrado, ContenidoPedido, EncabezadoPagina, FormularioEntidad, Insignia, Modal, Tarjeta, Vacio } from '../componentes_comunes.jsx'
import { Icono } from '../iconos.jsx'
import { PedirSesion } from '../sesion.jsx'

const iconoDelTipo = (tipo) => TIPOS_OBJETIVO.find((opcion) => opcion.valor === tipo)?.icono ?? 'objetivo'

// CRUD de Objetivos del usuario con la sesión iniciada (alcance mínimo: elegir el objetivo de la dieta)
export function Objetivos() {
  const { usuario, cargando } = useSesion()
  return (
    <div className="pagina">
      <EncabezadoPagina icono="objetivo" titulo="Mi objetivo" subtitulo="Elegí hacia dónde va tu dieta, hasta cuándo y con qué recetas." />
      {cargando ? <Cargando /> : usuario ? <PanelObjetivos usuario={usuario} /> : <PedirSesion texto="Los objetivos se guardan para cada usuario." />}
    </div>
  )
}

function PanelObjetivos({ usuario }) {
  const objetivos = usePedido(() => api.objetivos.listar({ idUsuario: usuario.id }), usuario.id)
  const recetas = usePedido(() => api.recetas.listar())
  const { ejecutar, enCurso } = useAccion()
  const [editando, setEditando] = useState(null) // null: cerrado, {}: alta, objetivo: modificación
  const [borrando, setBorrando] = useState(null)

  const guardar = async (datos) => {
    const esAlta = !editando.idObjetivo
    const cuerpo = { ...datos, idUsuario: usuario.id }
    const { ok } = await ejecutar(
      () => (esAlta ? api.objetivos.crear(cuerpo) : api.objetivos.actualizar(editando.idObjetivo, cuerpo)),
      esAlta ? '¡Objetivo creado! A darle' : 'Objetivo actualizado'
    )
    if (ok) {
      setEditando(null)
      objetivos.recargar()
    }
  }

  const borrar = async () => {
    const { ok } = await ejecutar(() => api.objetivos.borrar(borrando.idObjetivo), 'Objetivo borrado')
    setBorrando(null)
    if (ok) objetivos.recargar()
  }

  return (
    <div className="dos-columnas dos-columnas-ancha">
      <div className="columna">
        <div className="seccion-encabezado">
          <h2>Tus objetivos</h2>
          <Boton icono="mas" onClick={() => setEditando({})}>
            Nuevo objetivo
          </Boton>
        </div>
        <ContenidoPedido
          pedido={objetivos}
          vacio={
            <Vacio
              icono="objetivo"
              titulo="Todavía no elegiste un objetivo"
              texto="Bajar de peso, mantenerlo o ganar músculo: empezá por acá."
              accion={
                <Boton icono="mas" onClick={() => setEditando({})}>
                  Elegir mi objetivo
                </Boton>
              }
            />
          }
        >
          {(lista) =>
            lista.map((objetivo) => (
              <TarjetaObjetivo
                key={objetivo.idObjetivo}
                objetivo={objetivo}
                pesoActual={usuario.peso}
                recetas={recetas.datos ?? []}
                onEditar={() => setEditando(objetivo)}
                onBorrar={() => setBorrando(objetivo)}
              />
            ))
          }
        </ContenidoPedido>
      </div>

      <TarjetaPerfil usuario={usuario} />

      <Modal abierto={editando !== null} titulo={editando?.idObjetivo ? 'Editar objetivo' : 'Nuevo objetivo'} onCerrar={() => setEditando(null)} ancho="grande">
        {editando && (
          <FormularioObjetivo
            key={editando.idObjetivo ?? 'nuevo'}
            inicial={editando}
            pesoActual={usuario.peso}
            recetas={recetas.datos ?? []}
            onEnviar={guardar}
            onCancelar={() => setEditando(null)}
          />
        )}
      </Modal>
      <ConfirmarBorrado
        abierto={borrando !== null}
        texto={`Se va a borrar el objetivo "${borrando?.tipo}" con sus recetas elegidas.`}
        onConfirmar={borrar}
        onCerrar={() => setBorrando(null)}
        cargando={enCurso}
      />
    </div>
  )
}

// punto de partida del usuario: peso, altura e índice de masa corporal
function TarjetaPerfil({ usuario }) {
  const imc = calcularImc(usuario.peso, usuario.altura)
  return (
    <Tarjeta className="tarjeta-perfil">
      <div className="autor autor-grande">
        <Avatar nombre={usuario.nombre} grande />
        <div>
          <strong>{usuario.nombre}</strong>
          <div className="texto-suave chico">Tu punto de partida</div>
        </div>
      </div>
      <div className="datos-perfil">
        <div>
          <span className="sobretitulo">Peso</span>
          <strong>{numero(usuario.peso)} kg</strong>
        </div>
        <div>
          <span className="sobretitulo">Altura</span>
          <strong>{numero(usuario.altura)} cm</strong>
        </div>
        <div>
          <span className="sobretitulo">IMC</span>
          <strong>{numero(imc.valor)}</strong>
        </div>
      </div>
      <Insignia tono={imc.tono} icono="balanza">
        {imc.etiqueta}
      </Insignia>
      <p className="texto-suave chico">El IMC es solo una referencia general. Para un plan a tu medida consultá a un profesional de la salud.</p>
    </Tarjeta>
  )
}

function estadoDelObjetivo(objetivo) {
  if (diasHasta(objetivo.fechaInicio) > 0) return { etiqueta: 'Programado', tono: 'info' }
  if (diasHasta(objetivo.fechaFin) < 0) return { etiqueta: 'Terminado', tono: 'neutro' }
  return { etiqueta: 'En curso', tono: 'exito' }
}

function TarjetaObjetivo({ objetivo, pesoActual, recetas, onEditar, onBorrar }) {
  const estado = estadoDelObjetivo(objetivo)
  // se cuentan los dos extremos: del 1 al 31 de enero son 31 días, y el día de inicio ya cuenta como transcurrido
  const diasTotales = diasHasta(objetivo.fechaFin) - diasHasta(objetivo.fechaInicio) + 1
  const diasPasados = Math.min(diasTotales, Math.max(0, 1 - diasHasta(objetivo.fechaInicio)))
  const progreso = Math.round((diasPasados / diasTotales) * 100)
  const diferencia = objetivo.pesoDeseado - pesoActual
  const elegidas = recetas.filter((receta) => objetivo.recetasObjetivo.includes(receta.id))

  return (
    <Tarjeta className="tarjeta-objetivo">
      <div className="tarjeta-objetivo-encabezado">
        <span className="tarjeta-objetivo-icono">
          <Icono nombre={iconoDelTipo(objetivo.tipo)} tamano={24} />
        </span>
        <div className="tarjeta-objetivo-titulo">
          <strong>{objetivo.tipo}</strong>
          <span className="texto-suave chico">
            <Icono nombre="calendario" tamano={14} /> {fecha(objetivo.fechaInicio)} al {fecha(objetivo.fechaFin)}
          </span>
        </div>
        <Insignia tono={estado.tono}>{estado.etiqueta}</Insignia>
        <div className="acciones-fila">
          <BotonIcono icono="editar" etiqueta="Editar objetivo" onClick={onEditar} />
          <BotonIcono icono="borrar" etiqueta="Borrar objetivo" peligro onClick={onBorrar} />
        </div>
      </div>

      <div className="tarjeta-objetivo-pesos">
        <div>
          <span className="sobretitulo">Hoy</span>
          <strong>{numero(pesoActual)} kg</strong>
        </div>
        <Icono nombre="volver" className="flecha-derecha" />
        <div>
          <span className="sobretitulo">Meta</span>
          <strong>{numero(objetivo.pesoDeseado)} kg</strong>
        </div>
        <Insignia tono={diferencia === 0 ? 'neutro' : 'marca'}>
          {diferencia > 0 ? '+' : ''}
          {numero(diferencia)} kg
        </Insignia>
      </div>

      <div className="tarjeta-objetivo-meta">
        <Icono nombre="fuego" tamano={16} />
        <span>
          Meta diaria: <strong>{kcal(objetivo.caloriasDiarias ?? estimarCaloriasDiarias(pesoActual, objetivo.tipo))}</strong>
          {objetivo.caloriasDiarias === null && <span className="texto-suave"> (estimada con tu peso)</span>}
        </span>
        <a href="#/diario" className="enlace chico">
          Ver mi día
        </a>
      </div>

      <div className="progreso" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progreso} aria-label="Tiempo transcurrido">
        <div className="progreso-relleno" style={{ width: `${progreso}%` }} />
      </div>
      <span className="texto-suave chico">
        {diasPasados} de {diasTotales} días ({progreso}%)
      </span>

      {elegidas.length > 0 && (
        <div className="fila-insignias">
          {elegidas.map((receta) => (
            <a key={receta.id} href={`#/recetas/${receta.id}`} className="insignia insignia-neutro insignia-enlace">
              {receta.nombre} · {kcal(receta.caloriasTotales)}
            </a>
          ))}
        </div>
      )}
    </Tarjeta>
  )
}

// formulario del objetivo: el tipo se elige con tarjetas y las recetas con casillas; el resto con FormularioEntidad
function FormularioObjetivo({ inicial, pesoActual, recetas, onEnviar, onCancelar }) {
  const { avisar } = useAvisos()
  const [tipo, setTipo] = useState(inicial.tipo ?? TIPOS_OBJETIVO[0].valor)
  const [elegidas, setElegidas] = useState(() => inicial.recetasObjetivo ?? [])

  const campos = [
    {
      nombre: 'pesoDeseado',
      etiqueta: 'Peso deseado',
      tipo: 'number',
      requerido: true,
      min: LIMITES_USUARIO.pesoMinimo,
      max: LIMITES_USUARIO.pesoMaximo,
      sufijo: 'kg',
      porDefecto: pesoActual,
    },
    { nombre: 'fechaInicio', etiqueta: 'Desde', tipo: 'date', requerido: true, porDefecto: hoy(), ancho: 'medio' },
    { nombre: 'fechaFin', etiqueta: 'Hasta', tipo: 'date', requerido: true, porDefecto: sumarDias(hoy(), DURACION_OBJETIVO_SUGERIDA_DIAS), ancho: 'medio' },
    {
      nombre: 'caloriasDiarias',
      etiqueta: 'Meta de calorías por día',
      tipo: 'number',
      min: 1,
      sufijo: 'kcal',
      placeholder: String(estimarCaloriasDiarias(pesoActual, tipo)),
      ayuda: `Opcional. Si lo dejás vacío, Mi día usa una estimación con tu peso: ${kcal(estimarCaloriasDiarias(pesoActual, tipo))}.`,
    },
  ]

  const alternar = (id) => setElegidas((lista) => (lista.includes(id) ? lista.filter((otro) => otro !== id) : [...lista, id]))

  const enviar = async (datos) => {
    if (datos.fechaFin < datos.fechaInicio) {
      avisar('La fecha de fin no puede ser anterior a la de inicio', 'peligro')
      return
    }
    await onEnviar({ ...datos, tipo, recetasObjetivo: elegidas })
  }

  return (
    <FormularioEntidad campos={campos} inicial={inicial} onEnviar={enviar} onCancelar={onCancelar} textoBoton={inicial.idObjetivo ? 'Guardar cambios' : 'Crear objetivo'}>
      <fieldset className="subseccion">
        <legend className="campo-etiqueta">¿Qué querés lograr?</legend>
        <div className="opciones-tarjeta">
          {TIPOS_OBJETIVO.map((opcion) => (
            <label key={opcion.valor} className={`opcion-tarjeta ${tipo === opcion.valor ? 'elegida' : ''}`}>
              <input type="radio" name="tipo" value={opcion.valor} checked={tipo === opcion.valor} onChange={() => setTipo(opcion.valor)} />
              <Icono nombre={opcion.icono} tamano={26} />
              <strong>{opcion.valor}</strong>
              <span>{opcion.descripcion}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="subseccion">
        <legend className="campo-etiqueta">Recetas para tu objetivo {elegidas.length > 0 && <Insignia tono="marca">{elegidas.length}</Insignia>}</legend>
        {recetas.length === 0 ? (
          <p className="texto-suave chico">Todavía no hay recetas publicadas.</p>
        ) : (
          <div className="lista-casillas">
            {recetas.map((receta) => (
              <label key={receta.id} className="casilla">
                <input type="checkbox" checked={elegidas.includes(receta.id)} onChange={() => alternar(receta.id)} />
                <span>{receta.nombre}</span>
                <span className="texto-suave chico">{kcal(receta.caloriasTotales)}</span>
              </label>
            ))}
          </div>
        )}
      </fieldset>
    </FormularioEntidad>
  )
}
