// Valores del frontend agrupados en un solo lugar para poder ajustarlos fácilmente.
// Los tamaños y colores de la interfaz están como variables CSS al principio de index.css.

// todas las llamadas a la API empiezan con este prefijo (vite lo redirige al backend, ver vite.config.js)
export const API_BASE = '/api'

// los valores nutricionales se cargan cada esta cantidad de unidades del alimento (igual que en el backend)
export const CANTIDAD_BASE_NUTRICIONAL = 100

// cuánto dura una suscripción (igual que DURACION_SUSCRIPCION_DIAS en el backend), solo se usa para mostrarlo
export const DURACION_SUSCRIPCION_DIAS = 30

// a partir de cuántos días antes del vencimiento se avisa que la suscripción está por vencer
export const DIAS_AVISO_VENCIMIENTO = 7

// cuánto tiempo se ve un aviso (toast) antes de desaparecer
export const DURACION_AVISO_MS = 4000

// demora antes de aplicar los filtros mientras se escribe, para no pedir a la API en cada tecla
export const DEMORA_FILTROS_MS = 350

// tope de calorías del deslizador de filtros del listado de alimentos (kcal cada 100 g / ml)
export const CALORIAS_MAXIMAS_FILTRO = 900

// cantidad sugerida al agregar un alimento a la calculadora o a una receta
export const CANTIDAD_INICIAL_ALIMENTO = 100

// cuántas recetas se muestran en la portada
export const RECETAS_EN_PORTADA = 3

// cuántos nutrientes se muestran como etiquetas en las tarjetas de alimentos
export const NUTRIENTES_EN_TARJETA = 3

// rangos del índice de masa corporal (IMC) para mostrar una referencia en el perfil del usuario
export const RANGOS_IMC = [
  { hasta: 18.5, etiqueta: 'Bajo peso', tono: 'aviso' },
  { hasta: 25, etiqueta: 'Saludable', tono: 'exito' },
  { hasta: 30, etiqueta: 'Sobrepeso', tono: 'aviso' },
  { hasta: Infinity, etiqueta: 'Obesidad', tono: 'peligro' },
]

// opciones fijas de los formularios
export const TIPOS_OBJETIVO = [
  { valor: 'Bajar de peso', descripcion: 'Déficit calórico moderado y recetas livianas', icono: 'bajar' },
  { valor: 'Mantener peso', descripcion: 'Comer equilibrado sin cambiar tu peso', icono: 'mantener' },
  { valor: 'Aumentar masa muscular', descripcion: 'Más proteínas y un pequeño superávit', icono: 'subir' },
]
export const UNIDADES_MEDIDA_ALIMENTO = ['gramos', 'mililitros']
export const UNIDADES_MEDIDA_NUTRIENTE = ['gramos', 'miligramos', 'microgramos', 'kcal']
export const TIPOS_USUARIO = ['Free', 'Vip']

// nombres de nutrientes que se dibujan en el gráfico de macronutrientes (deben coincidir con los cargados en la base)
export const MACRONUTRIENTES = [
  { nombre: 'Proteínas', color: 'var(--color-proteina)' },
  { nombre: 'Carbohidratos', color: 'var(--color-carbohidrato)' },
  { nombre: 'Grasas', color: 'var(--color-grasa)' },
]

// clave del navegador donde se recuerda el usuario con la sesión iniciada
export const CLAVE_SESION = 'bizz-fitness-usuario'

// límites de los formularios de usuario (peso en kg y altura en cm)
export const LIMITES_USUARIO = { pesoMinimo: 20, pesoMaximo: 400, alturaMinima: 80, alturaMaxima: 250 }

// largo máximo de los textos (igual que las columnas varchar de docs/TP-DSW.sql)
export const LARGO_MAXIMO_NOMBRE = 50

// duración sugerida al crear un objetivo nuevo (la fecha de fin se puede cambiar)
export const DURACION_OBJETIVO_SUGERIDA_DIAS = 90

// ---------- diario de consumo ----------

// momentos del día del diario (los nombres deben coincidir con MOMENTOS_DEL_DIA del backend)
export const MOMENTOS_DEL_DIA = [
  { nombre: 'Desayuno', icono: 'sol' },
  { nombre: 'Almuerzo', icono: 'plato' },
  { nombre: 'Merienda', icono: 'taza' },
  { nombre: 'Cena', icono: 'luna' },
  { nombre: 'Colación', icono: 'alimento' },
]

// cuántos días muestra el gráfico del historial del diario
export const DIAS_HISTORIAL_DIARIO = 7

// botones rápidos para anotar una parte de una receta (1 = la receta entera)
export const PORCIONES_RECETA = [0.5, 1, 1.5, 2]

// un día cuenta como "en la meta" si las calorías quedaron a menos de este porcentaje de la meta (0.1 = 10 %)
export const MARGEN_META_CALORIAS = 0.1

// meta estimada cuando el objetivo no tiene una propia (igual que en src/shared/constantes.ts del backend):
// peso (kg) x KCAL_POR_KG_MANTENIMIENTO + el ajuste del tipo de objetivo
export const KCAL_POR_KG_MANTENIMIENTO = 30
export const AJUSTE_CALORIAS_POR_TIPO = { 'Bajar de peso': -500, 'Mantener peso': 0, 'Aumentar masa muscular': 300 }
