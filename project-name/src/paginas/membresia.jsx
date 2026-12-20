import { useState } from 'react'
import { api } from '../api.js'
import { DIAS_AVISO_VENCIMIENTO, DURACION_SUSCRIPCION_DIAS, LARGO_MAXIMO_NOMBRE } from '../config.js'
import { useAccion, usePedido, useSesion } from '../hooks.js'
import { diasHasta, fecha, hoy, pesos, sumarDias } from '../formato.js'
import { Boton, BotonIcono, Cargando, ConfirmarBorrado, ContenidoPedido, CrudTabla, EncabezadoPagina, Insignia, Modal, Tarjeta, Vacio } from '../componentes_comunes.jsx'
import { Icono } from '../iconos.jsx'
import { PedirSesion } from '../sesion.jsx'

const PESTANAS = [
  { clave: 'planes', titulo: 'Planes', icono: 'membresia' },
  { clave: 'administracion', titulo: 'Administración', icono: 'editar' },
]

// Membresía: CUU Registrar Suscripción + CRUD de Categorías de suscripción y su historial de precios
export function Membresia() {
  const [pestana, setPestana] = useState(PESTANAS[0].clave)
  const categorias = usePedido(() => api.categorias.listar())

  return (
    <div className="pagina">
      <EncabezadoPagina icono="membresia" titulo="Membresía" subtitulo={`Planes de ${DURACION_SUSCRIPCION_DIAS} días con funciones exclusivas.`} />
      <div className="pestanas" role="tablist">
        {PESTANAS.map((opcion) => (
          <button
            key={opcion.clave}
            type="button"
            role="tab"
            aria-selected={pestana === opcion.clave}
            className={pestana === opcion.clave ? 'activa' : ''}
            onClick={() => setPestana(opcion.clave)}
          >
            <Icono nombre={opcion.icono} tamano={16} /> {opcion.titulo}
          </button>
        ))}
      </div>
      {pestana === 'planes' ? <Planes categorias={categorias} /> : <Administracion alCambiarCategorias={categorias.recargar} />}
    </div>
  )
}

// ---------- planes y suscripciones del usuario ----------

function estadoDeSuscripcion(suscripcion) {
  const restantes = diasHasta(suscripcion.fechaFin)
  if (diasHasta(suscripcion.fechaInicio) > 0) return { etiqueta: `Empieza el ${fecha(suscripcion.fechaInicio)}`, tono: 'info' }
  if (restantes < 0) return { etiqueta: 'Vencida', tono: 'neutro' }
  if (restantes <= DIAS_AVISO_VENCIMIENTO) return { etiqueta: restantes === 0 ? 'Vence hoy' : `Vence en ${restantes} ${restantes === 1 ? 'día' : 'días'}`, tono: 'aviso' }
  return { etiqueta: `Activa, quedan ${restantes} días`, tono: 'exito' }
}

function Planes({ categorias }) {
  const { usuario, cargando } = useSesion()
  const suscripciones = usePedido(() => (usuario ? api.suscripciones.listar({ idUsuario: usuario.id }) : Promise.resolve([])), usuario?.id ?? 'sin-sesion')
  const { ejecutar, enCurso } = useAccion()
  const [eligiendo, setEligiendo] = useState(null)
  const [cancelando, setCancelando] = useState(null)

  // una suscripción nueva empieza hoy, o el día después de la última que todavía no venció (renovación)
  const vigentes = (suscripciones.datos ?? []).filter((s) => diasHasta(s.fechaFin) >= 0)
  const ultimoDia = vigentes.reduce((maximo, s) => (s.fechaFin > maximo ? s.fechaFin : maximo), '')
  const inicioNueva = ultimoDia ? sumarDias(ultimoDia, 1) : hoy()

  const suscribirse = async () => {
    const { ok } = await ejecutar(
      () => api.suscripciones.crear({ idUsuario: usuario.id, idCategoria: eligiendo.id, fechaInicio: inicioNueva }),
      `¡Listo! Ya sos ${eligiendo.nombre}`
    )
    setEligiendo(null)
    if (ok) suscripciones.recargar()
  }

  const cancelar = async () => {
    const { ok } = await ejecutar(() => api.suscripciones.borrar(cancelando.id), 'Suscripción cancelada')
    setCancelando(null)
    if (ok) suscripciones.recargar()
  }

  return (
    <>
      <ContenidoPedido pedido={categorias} vacio={<Vacio icono="membresia" titulo="Todavía no hay planes" texto="Creá una categoría y su precio en Administración." />}>
        {(lista) => (
          <div className="grilla-planes">
            {lista.map((categoria, indice) => (
              <Tarjeta key={categoria.id} className={`tarjeta-plan ${indice === lista.length - 1 ? 'tarjeta-plan-destacada' : ''}`}>
                <span className="tarjeta-plan-icono">
                  <Icono nombre="membresia" tamano={24} />
                </span>
                <h3>{categoria.nombre}</h3>
                <p className="texto-suave">{categoria.descripcion}</p>
                <div className="tarjeta-plan-precio">
                  {categoria.precioVigente === null ? (
                    <span className="texto-suave">Sin precio vigente</span>
                  ) : (
                    <>
                      <strong>{pesos(categoria.precioVigente)}</strong>
                      <span className="texto-suave"> / {DURACION_SUSCRIPCION_DIAS} días</span>
                    </>
                  )}
                </div>
                <Boton
                  icono={vigentes.length > 0 ? 'calendario' : 'tarjeta'}
                  disabled={!usuario || categoria.precioVigente === null}
                  onClick={() => setEligiendo(categoria)}
                  title={!usuario ? 'Iniciá sesión para suscribirte' : undefined}
                >
                  {vigentes.length > 0 ? 'Renovar con este plan' : 'Suscribirme'}
                </Boton>
              </Tarjeta>
            ))}
          </div>
        )}
      </ContenidoPedido>

      <section className="seccion">
        <div className="seccion-encabezado">
          <h2>Mis suscripciones</h2>
        </div>
        {cargando ? (
          <Cargando />
        ) : !usuario ? (
          <PedirSesion texto="Para suscribirte necesitamos saber quién sos." />
        ) : (
          <ContenidoPedido pedido={suscripciones} vacio={<Vacio icono="tarjeta" titulo="Todavía no tenés suscripciones" texto="Elegí un plan para empezar." />}>
            {(lista) => (
              <div className="lista-suscripciones">
                {lista.map((suscripcion) => {
                  const estado = estadoDeSuscripcion(suscripcion)
                  return (
                    <Tarjeta key={suscripcion.id} className="fila-suscripcion">
                      <span className="tarjeta-plan-icono chico">
                        <Icono nombre="membresia" tamano={18} />
                      </span>
                      <div className="fila-suscripcion-texto">
                        <strong>{suscripcion.nombreCategoria}</strong>
                        <span className="texto-suave chico">
                          {fecha(suscripcion.fechaInicio)} al {fecha(suscripcion.fechaFin)} · {pesos(suscripcion.monto)}
                        </span>
                      </div>
                      <Insignia tono={estado.tono}>{estado.etiqueta}</Insignia>
                      {diasHasta(suscripcion.fechaFin) >= 0 && <BotonIcono icono="borrar" etiqueta="Cancelar suscripción" peligro onClick={() => setCancelando(suscripcion)} />}
                    </Tarjeta>
                  )
                })}
              </div>
            )}
          </ContenidoPedido>
        )}
      </section>

      <Modal abierto={eligiendo !== null} titulo={`Suscribirme a ${eligiendo?.nombre ?? ''}`} onCerrar={() => setEligiendo(null)} ancho="chico">
        {eligiendo && (
          <>
            <ul className="lista-resumen">
              <li>
                <span>Desde</span>
                <strong>{fecha(inicioNueva)}</strong>
              </li>
              <li>
                <span>Hasta</span>
                <strong>{fecha(sumarDias(inicioNueva, DURACION_SUSCRIPCION_DIAS - 1))}</strong>
              </li>
              <li>
                <span>Precio</span>
                <strong>{pesos(eligiendo.precioVigente)}</strong>
              </li>
            </ul>
            <p className="texto-suave chico">
              {ultimoDia ? 'Empieza cuando termina tu suscripción actual. ' : ''}Se cobra el precio vigente en la fecha de inicio. El pago es simulado: la
              suscripción queda registrada al confirmar.
            </p>
            <div className="acciones-formulario">
              <Boton variante="fantasma" onClick={() => setEligiendo(null)}>
                Cancelar
              </Boton>
              <Boton icono="check" cargando={enCurso} onClick={suscribirse}>
                Confirmar suscripción
              </Boton>
            </div>
          </>
        )}
      </Modal>
      <ConfirmarBorrado
        abierto={cancelando !== null}
        texto={`Se va a cancelar tu suscripción ${cancelando?.nombreCategoria} del ${fecha(cancelando?.fechaInicio)} al ${fecha(cancelando?.fechaFin)}.`}
        onConfirmar={cancelar}
        onCerrar={() => setCancelando(null)}
        cargando={enCurso}
      />
    </>
  )
}

// ---------- administración: categorías, precios y todas las suscripciones ----------

const CAMPOS_CATEGORIA = [
  { nombre: 'nombre', etiqueta: 'Nombre', requerido: true, largoMaximo: LARGO_MAXIMO_NOMBRE, placeholder: 'Ej: Premium' },
  { nombre: 'descripcion', etiqueta: 'Qué incluye', tipo: 'textarea', requerido: true, filas: 3 },
]

function Administracion({ alCambiarCategorias }) {
  const categorias = usePedido(() => api.categorias.listar())
  const [versionPrecios, setVersionPrecios] = useState(0)

  const alCambiar = () => {
    categorias.recargar()
    alCambiarCategorias()
    setVersionPrecios((v) => v + 1)
  }

  const nombreCategoria = (id) => categorias.datos?.find((c) => c.id === id)?.nombre ?? `#${id}`
  const camposPrecio = [
    {
      nombre: 'idCategoria',
      etiqueta: 'Categoría',
      tipo: 'select',
      requerido: true,
      numerico: true,
      opciones: (categorias.datos ?? []).map((c) => ({ valor: c.id, etiqueta: c.nombre })),
    },
    { nombre: 'valor', etiqueta: 'Precio', tipo: 'number', requerido: true, min: 0, sufijo: '$', ancho: 'medio' },
    { nombre: 'fechaDesde', etiqueta: 'Vigente desde', tipo: 'date', requerido: true, porDefecto: hoy(), ancho: 'medio' },
  ]

  return (
    <div className="columna">
      <section className="seccion">
        <h2>Categorías de suscripción</h2>
        <CrudTabla
          recurso={api.categorias}
          nombre="categoría"
          genero="a"
          campos={CAMPOS_CATEGORIA}
          alCambiar={alCambiar}
          vacio={<Vacio icono="membresia" titulo="No hay categorías" />}
          columnas={[
            { titulo: 'Nombre', render: (fila) => <strong>{fila.nombre}</strong> },
            { titulo: 'Qué incluye', campo: 'descripcion' },
            { titulo: 'Precio vigente', alinear: 'derecha', render: (fila) => (fila.precioVigente === null ? <Insignia tono="aviso">Sin precio</Insignia> : pesos(fila.precioVigente)) },
          ]}
        />
      </section>

      <section className="seccion">
        <h2>Historial de precios</h2>
        <p className="texto-suave chico">Cada categoría cobra el precio con la fecha más reciente que ya empezó. Cargá uno a futuro para programar un aumento.</p>
        <CrudTabla
          key={versionPrecios}
          recurso={api.precios}
          nombre="precio"
          campos={camposPrecio}
          alCambiar={alCambiar}
          vacio={<Vacio icono="tarjeta" titulo="No hay precios cargados" />}
          columnas={[
            { titulo: 'Categoría', render: (fila) => nombreCategoria(fila.idCategoria) },
            { titulo: 'Vigente desde', render: (fila) => (diasHasta(fila.fechaDesde) > 0 ? <Insignia tono="info">{fecha(fila.fechaDesde)}</Insignia> : fecha(fila.fechaDesde)) },
            { titulo: 'Precio', alinear: 'derecha', render: (fila) => <strong>{pesos(fila.valor)}</strong> },
          ]}
        />
      </section>

      <section className="seccion">
        <h2>Todas las suscripciones</h2>
        <TodasLasSuscripciones key={versionPrecios} />
      </section>
    </div>
  )
}

function TodasLasSuscripciones() {
  const pedido = usePedido(() => api.suscripciones.listar())
  return (
    <Tarjeta className="tarjeta-tabla">
      <ContenidoPedido pedido={pedido} vacio={<Vacio icono="tarjeta" titulo="Nadie se suscribió todavía" />}>
        {(lista) => (
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Categoría</th>
                  <th>Período</th>
                  <th className="a-la-derecha">Monto</th>
                  <th className="a-la-derecha">Estado</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((suscripcion) => {
                  const estado = estadoDeSuscripcion(suscripcion)
                  return (
                    <tr key={suscripcion.id}>
                      <td>{suscripcion.nombreUsuario}</td>
                      <td>{suscripcion.nombreCategoria}</td>
                      <td>
                        {fecha(suscripcion.fechaInicio)} al {fecha(suscripcion.fechaFin)}
                      </td>
                      <td className="a-la-derecha">{pesos(suscripcion.monto)}</td>
                      <td className="a-la-derecha">
                        <Insignia tono={estado.tono}>{estado.etiqueta}</Insignia>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </ContenidoPedido>
    </Tarjeta>
  )
}
