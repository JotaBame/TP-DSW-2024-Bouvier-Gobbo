import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from './api.js'
import { CLAVE_SESION, DURACION_AVISO_MS } from './config.js'
import { AvisosContexto, SesionContexto } from './hooks.js'
import { Icono } from './iconos.jsx'

// La "sesión" es solo el usuario elegido al iniciar sesión: el modelo no tiene contraseñas,
// así que se recuerda su id en el navegador para saber quién crea recetas, objetivos y suscripciones.
export function ProveedorSesion({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [cargando, setCargando] = useState(() => Boolean(localStorage.getItem(CLAVE_SESION)))

  const iniciarSesion = useCallback((nuevo) => {
    localStorage.setItem(CLAVE_SESION, String(nuevo.id))
    setUsuario(nuevo)
  }, [])

  const cerrarSesion = useCallback(() => {
    localStorage.removeItem(CLAVE_SESION)
    setUsuario(null)
  }, [])

  // vuelve a leer el usuario (ej: después de editar su peso)
  const refrescarUsuario = useCallback(async () => {
    const id = localStorage.getItem(CLAVE_SESION)
    if (!id) return
    try {
      setUsuario(await api.usuarios.obtener(id))
    } catch {
      // si el usuario se borró o la API no responde, se cierra la sesión
      cerrarSesion()
    } finally {
      setCargando(false)
    }
  }, [cerrarSesion])

  useEffect(() => {
    refrescarUsuario()
  }, [refrescarUsuario])

  const valor = useMemo(
    () => ({ usuario, cargando, iniciarSesion, cerrarSesion, refrescarUsuario }),
    [usuario, cargando, iniciarSesion, cerrarSesion, refrescarUsuario]
  )
  return <SesionContexto.Provider value={valor}>{children}</SesionContexto.Provider>
}

// id de cada aviso (no se usa crypto.randomUUID porque no existe fuera de https o localhost)
let contadorAvisos = 0

const ICONO_POR_TONO = { exito: 'check', peligro: 'alerta', info: 'info' }

// avisos flotantes (toasts) que desaparecen solos
export function ProveedorAvisos({ children }) {
  const [avisos, setAvisos] = useState([])

  const quitar = useCallback((id) => setAvisos((lista) => lista.filter((aviso) => aviso.id !== id)), [])

  const avisar = useCallback(
    (mensaje, tono = 'info') => {
      const id = ++contadorAvisos
      setAvisos((lista) => [...lista, { id, mensaje, tono }])
      setTimeout(() => quitar(id), DURACION_AVISO_MS)
    },
    [quitar]
  )

  const valor = useMemo(() => ({ avisar }), [avisar])
  return (
    <AvisosContexto.Provider value={valor}>
      {children}
      <div className="avisos" role="status" aria-live="polite">
        {avisos.map((aviso) => (
          <div key={aviso.id} className={`aviso aviso-${aviso.tono}`}>
            <Icono nombre={ICONO_POR_TONO[aviso.tono]} />
            <span>{aviso.mensaje}</span>
            <button className="aviso-cerrar" onClick={() => quitar(aviso.id)} aria-label="Cerrar aviso">
              <Icono nombre="cerrar" />
            </button>
          </div>
        ))}
      </div>
    </AvisosContexto.Provider>
  )
}
