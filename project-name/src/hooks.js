import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

// contextos compartidos por toda la app (los proveedores están en contexto.jsx)
export const SesionContexto = createContext(null)
export const AvisosContexto = createContext(null)

export const useSesion = () => useContext(SesionContexto)
export const useAvisos = () => useContext(AvisosContexto)

// ---------- navegación ----------
// la app usa rutas con # (ej: #/alimentos/3?nombre=yog) para no depender de una librería de ruteo

function leerRuta() {
  const [camino, consulta = ''] = (window.location.hash.slice(1) || '/').split('?')
  return {
    partes: camino.split('/').filter(Boolean),
    query: Object.fromEntries(new URLSearchParams(consulta)),
  }
}

export function useRuta() {
  const [ruta, setRuta] = useState(leerRuta)
  useEffect(() => {
    const alCambiar = () => {
      setRuta(leerRuta())
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    window.addEventListener('hashchange', alCambiar)
    return () => window.removeEventListener('hashchange', alCambiar)
  }, [])
  return ruta
}

export function navegar(camino) {
  window.location.hash = camino
}

// ---------- pedidos a la API ----------
// ejecuta 'funcion' (que devuelve una promesa) y expone sus estados: cargando, error y datos
// 'clave' identifica el pedido: cuando cambia (ej: cambian los filtros) se vuelve a pedir
export function usePedido(funcion, clave = '') {
  const [estado, setEstado] = useState({ datos: undefined, cargando: true, error: null })
  const [version, setVersion] = useState(0)
  const funcionActual = useRef(funcion)
  funcionActual.current = funcion

  useEffect(() => {
    let vigente = true
    setEstado((anterior) => ({ ...anterior, cargando: true, error: null }))
    funcionActual
      .current()
      .then((datos) => vigente && setEstado({ datos, cargando: false, error: null }))
      .catch((error) => vigente && setEstado((anterior) => ({ ...anterior, cargando: false, error })))
    // si llega una respuesta vieja después de una más nueva, se descarta
    return () => {
      vigente = false
    }
  }, [clave, version])

  const recargar = useCallback(() => setVersion((v) => v + 1), [])
  return { ...estado, recargar }
}

// devuelve 'valor' recién cuando dejó de cambiar durante 'demora' milisegundos
export function useDemorado(valor, demora) {
  const [demorado, setDemorado] = useState(valor)
  useEffect(() => {
    const temporizador = setTimeout(() => setDemorado(valor), demora)
    return () => clearTimeout(temporizador)
  }, [valor, demora])
  return demorado
}

// ejecuta una acción que modifica datos (alta, baja, modificación) mostrando un aviso con el resultado
export function useAccion() {
  const { avisar } = useAvisos()
  const [enCurso, setEnCurso] = useState(false)

  const ejecutar = useCallback(
    async (accion, mensajeExito) => {
      setEnCurso(true)
      try {
        const resultado = await accion()
        if (mensajeExito) avisar(mensajeExito, 'exito')
        return { ok: true, resultado }
      } catch (error) {
        avisar(error.message, 'peligro')
        return { ok: false, error }
      } finally {
        setEnCurso(false)
      }
    },
    [avisar]
  )

  return { ejecutar, enCurso }
}
