// Campos de los formularios que se usan en más de una pantalla (ver FormularioEntidad en componentes_comunes.jsx).
import { CANTIDAD_BASE_NUTRICIONAL, LARGO_MAXIMO_NOMBRE, LIMITES_USUARIO, TIPOS_USUARIO, UNIDADES_MEDIDA_ALIMENTO } from './config.js'

// campos del usuario, compartidos por el CRUD y el registro (CUU Registrar usuario)
export const CAMPOS_USUARIO = [
  { nombre: 'nombre', etiqueta: 'Nombre', requerido: true, largoMaximo: LARGO_MAXIMO_NOMBRE, placeholder: 'Ej: Mordecai' },
  { nombre: 'email', etiqueta: 'Email', tipo: 'email', requerido: true, placeholder: 'nombre@ejemplo.com' },
  {
    nombre: 'peso',
    etiqueta: 'Peso',
    tipo: 'number',
    requerido: true,
    min: LIMITES_USUARIO.pesoMinimo,
    max: LIMITES_USUARIO.pesoMaximo,
    sufijo: 'kg',
    ancho: 'medio',
  },
  {
    nombre: 'altura',
    etiqueta: 'Altura',
    tipo: 'number',
    requerido: true,
    min: LIMITES_USUARIO.alturaMinima,
    max: LIMITES_USUARIO.alturaMaxima,
    sufijo: 'cm',
    ancho: 'medio',
  },
  { nombre: 'tipo', etiqueta: 'Tipo de cuenta', tipo: 'select', requerido: true, opciones: TIPOS_USUARIO, porDefecto: TIPOS_USUARIO[0] },
]

// campos del alimento, compartidos por el alta (CUU Registrar alimento) y la edición desde el detalle
export const CAMPOS_ALIMENTO = [
  { nombre: 'nombre', etiqueta: 'Nombre', requerido: true, largoMaximo: LARGO_MAXIMO_NOMBRE, placeholder: 'Ej: Yogurt natural', ancho: 'medio' },
  { nombre: 'marca', etiqueta: 'Marca', requerido: true, largoMaximo: LARGO_MAXIMO_NOMBRE, placeholder: 'Ej: La Serenísima', ancho: 'medio' },
  { nombre: 'unidadMedida', etiqueta: 'Unidad de medida', tipo: 'select', requerido: true, opciones: UNIDADES_MEDIDA_ALIMENTO, porDefecto: UNIDADES_MEDIDA_ALIMENTO[0], ancho: 'medio' },
  {
    nombre: 'calorias',
    etiqueta: `Calorías cada ${CANTIDAD_BASE_NUTRICIONAL} g o ml`,
    tipo: 'number',
    requerido: true,
    min: 0,
    sufijo: 'kcal',
    ancho: 'medio',
  },
  { nombre: 'presentacion', etiqueta: 'Foto del producto', tipo: 'url', placeholder: 'https://…', ayuda: 'Opcional: dirección de una imagen.' },
]

// campos de la receta, compartidos por el alta (CUU Registrar receta) y la edición desde el detalle
export const CAMPOS_RECETA = [
  { nombre: 'nombre', etiqueta: 'Nombre', requerido: true, largoMaximo: LARGO_MAXIMO_NOMBRE, placeholder: 'Ej: Avena con frutos rojos' },
  { nombre: 'Descripcion', etiqueta: 'Preparación', tipo: 'textarea', requerido: true, filas: 6, placeholder: 'Contá los pasos para prepararla' },
]
