import { API_BASE } from './config.js'

// hace un pedido a la API y devuelve el JSON; si la API responde con error, lanza un Error con su mensaje
async function pedir(ruta, { metodo = 'GET', datos } = {}) {
  let respuesta
  try {
    respuesta = await fetch(`${API_BASE}${ruta}`, {
      method: metodo,
      headers: datos ? { 'Content-Type': 'application/json' } : undefined,
      body: datos ? JSON.stringify(datos) : undefined,
    })
  } catch {
    throw new Error('No se pudo conectar con el servidor. ¿Está corriendo la API?')
  }

  const cuerpo = await respuesta.json().catch(() => ({}))
  if (!respuesta.ok) {
    throw new Error(cuerpo.message ?? `La API respondió con el error ${respuesta.status}`)
  }
  return cuerpo
}

// arma '?clave=valor' sin los filtros vacíos
function armarConsulta(filtros = {}) {
  const parametros = new URLSearchParams()
  Object.entries(filtros).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') parametros.set(clave, valor)
  })
  const texto = parametros.toString()
  return texto ? `?${texto}` : ''
}

// las 5 operaciones del CRUD de una entidad
// claveLista: nombre del arreglo en la respuesta del listado ({ usuarios: [...] })
// claveCreado: nombre del objeto creado en la respuesta del alta ({ usuario: {...} })
function crearRecurso(ruta, claveLista, claveCreado) {
  return {
    listar: async (filtros) => (await pedir(`${ruta}${armarConsulta(filtros)}`))[claveLista],
    obtener: (id) => pedir(`${ruta}/${id}`),
    crear: async (datos) => (await pedir(ruta, { metodo: 'POST', datos }))[claveCreado],
    actualizar: (id, datos) => pedir(`${ruta}/${id}`, { metodo: 'PUT', datos }),
    borrar: (id) => pedir(`${ruta}/${id}`, { metodo: 'DELETE' }),
  }
}

export const api = {
  usuarios: crearRecurso('/usuarios', 'usuarios', 'usuario'),
  objetivos: crearRecurso('/objetivos', 'objetivos', 'objetivo'),
  alimentos: {
    ...crearRecurso('/alimentos', 'alimentos', 'alimento'),
    // items: [{ idAlimento, cantidad }] => { detalle: [...], total }
    calcularCalorias: (items) => pedir('/alimentos/calorias', { metodo: 'POST', datos: { items } }),
  },
  nutrientes: crearRecurso('/nutriente', 'nutrientes', 'nutriente'),
  alimentoNutrientes: crearRecurso('/alimentoNutriente', 'alimentoNutrientes', 'alimentoNutriente'),
  recetas: crearRecurso('/receta', 'recetas', 'receta'),
  alimentoRecetas: crearRecurso('/alimentoReceta', 'alimentoRecetas', 'alimentoReceta'),
  categorias: crearRecurso('/categorias', 'categorias', 'categoria'),
  precios: crearRecurso('/precios', 'precios', 'precio'),
  suscripciones: crearRecurso('/suscripciones', 'suscripciones', 'suscripcion'),
  consumos: {
    ...crearRecurso('/consumos', 'consumos', 'consumo'),
    // resumen de un día: registros por momento, total y meta del objetivo vigente
    dia: (idUsuario, fecha) => pedir(`/consumos/dia${armarConsulta({ idUsuario, fecha })}`),
    // calorías y meta de cada uno de los 'dias' días que terminan en 'hasta'
    historial: async (idUsuario, hasta, dias) => (await pedir(`/consumos/historial${armarConsulta({ idUsuario, hasta, dias })}`)).dias,
  },
}
