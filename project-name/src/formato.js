import { AJUSTE_CALORIAS_POR_TIPO, CANTIDAD_BASE_NUTRICIONAL, KCAL_POR_KG_MANTENIMIENTO, RANGOS_IMC } from './config.js'

const formatoKcal = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 })
const formatoNumero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })
const formatoPesos = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })
const formatoFechaLarga = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const formatoDiaCorto = new Intl.DateTimeFormat('es-AR', { weekday: 'short', timeZone: 'UTC' })
const formatoFecha = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

const MILISEGUNDOS_POR_DIA = 24 * 60 * 60 * 1000

export const kcal = (valor) => `${formatoKcal.format(valor ?? 0)} kcal`
export const numero = (valor) => formatoNumero.format(valor ?? 0)
// el + 0 evita que se muestre "-$ 0" cuando el valor es -0
export const pesos = (valor) => formatoPesos.format((valor ?? 0) + 0)

// las fechas viajan como 'AAAA-MM-DD'; se interpretan en UTC para que no se corran un día
export const fecha = (texto) => (texto ? formatoFecha.format(new Date(`${texto.slice(0, 10)}T00:00:00Z`)) : '—')

// fecha de hoy en formato 'AAAA-MM-DD' según la hora local
export function hoy() {
  const ahora = new Date()
  return [ahora.getFullYear(), ahora.getMonth() + 1, ahora.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
}

// días que faltan desde hoy hasta la fecha (negativo si ya pasó)
export function diasHasta(texto) {
  const destino = Date.parse(`${texto.slice(0, 10)}T00:00:00Z`)
  const inicioHoy = Date.parse(`${hoy()}T00:00:00Z`)
  return Math.round((destino - inicioHoy) / MILISEGUNDOS_POR_DIA)
}

export function sumarDias(texto, dias) {
  return new Date(Date.parse(`${texto}T00:00:00Z`) + dias * MILISEGUNDOS_POR_DIA).toISOString().slice(0, 10)
}

// índice de masa corporal con su referencia (peso en kg, altura en cm)
export function calcularImc(peso, altura) {
  const metros = altura / 100
  const valor = peso / (metros * metros)
  return { valor, ...RANGOS_IMC.find((rango) => valor < rango.hasta) }
}

// iniciales para los avatares y las tarjetas sin imagen
export const iniciales = (texto = '') =>
  texto.split(/\s+/).filter(Boolean).slice(0, 2).map((palabra) => palabra[0].toUpperCase()).join('')

// tono estable (0-359) a partir de un texto, para que cada alimento tenga siempre el mismo color
export function tonoDesdeTexto(texto = '') {
  let suma = 0
  for (const letra of texto) suma = (suma * 31 + letra.charCodeAt(0)) % 360
  return suma
}

// abreviatura de una unidad de medida para mostrar al lado de las cantidades
const ABREVIATURAS = { gramos: 'g', mililitros: 'ml', miligramos: 'mg', microgramos: 'µg', kilogramos: 'kg', litros: 'l', kcal: 'kcal' }
export const abreviar = (unidad = '') => ABREVIATURAS[unidad.toLowerCase()] ?? unidad

// calorías de una cantidad de un alimento (sus calorías están cargadas cada CANTIDAD_BASE_NUTRICIONAL unidades)
// se usa para mostrar una vista previa mientras se escribe; el cálculo oficial lo hace la API
export const caloriasDe = (alimento, cantidad) => (alimento ? (alimento.calorias * (Number(cantidad) || 0)) / CANTIDAD_BASE_NUTRICIONAL : 0)

// 'sábado 19 de diciembre' y 'sáb' para el diario
export const fechaLarga = (texto) => formatoFechaLarga.format(new Date(`${texto}T00:00:00Z`))
export const diaCorto = (texto) => formatoDiaCorto.format(new Date(`${texto}T00:00:00Z`)).replace('.', '')

// meta diaria estimada con el peso y el tipo de objetivo (la misma cuenta que hace la API)
export const estimarCaloriasDiarias = (peso, tipo) => Math.round(peso * KCAL_POR_KG_MANTENIMIENTO + (AJUSTE_CALORIAS_POR_TIPO[tipo] ?? 0))
