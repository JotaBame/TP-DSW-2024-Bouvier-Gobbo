//primero las variables de entorno (.env), antes de que se cree la conexión a la base de datos
import './shared/entorno.js'
import express, { Request, Response, NextFunction } from 'express'
 import usuariorouter from './objects/usuarios/usuarios.rutas.js'
import objetivorouter from './objects/objetivo/objetivo.rutas.js'
import alimentorouter from './objects/alimentos/alimento.rutas.js'
import nutrienterouter from './objects/nutriente/nutriente.rutas.js'
import alimentoNutrienterouter from './objects/alimentoNutriente/alimentoNutriente.rutas.js'
import recetarouter from './objects/receta/receta.rutas.js'
import alimentoRecetarouter from './objects/alimentoReceta/alimentoReceta.rutas.js'
import categoriarouter from './objects/categoria/categoria.rutas.js'
import preciorouter from './objects/precio/precio.rutas.js'
import suscripcionrouter from './objects/suscripcion/suscripcion.rutas.js'
import consumorouter from './objects/consumo/consumo.rutas.js'
import { manejarErrores, rutaNoEncontrada } from './shared/manejoErrores.js'
import { PUERTO } from './shared/constantes.js'
import { servirFrontend } from './shared/sitio.js'

const app = express()
app.use(express.json()) 
app.use('/api/usuarios', usuariorouter)
app.use('/api/objetivos', objetivorouter)
app.use('/api/alimentos', alimentorouter)
//las rutas siguientes respetan los nombres que ya usaban los archivos .http de cada entidad
app.use('/api/nutriente', nutrienterouter)
app.use('/api/alimentoNutriente', alimentoNutrienterouter)
app.use('/api/receta', recetarouter)
app.use('/api/alimentoReceta', alimentoRecetarouter)
app.use('/api/categorias', categoriarouter)
app.use('/api/precios', preciorouter)
app.use('/api/suscripciones', suscripcionrouter)
app.use('/api/consumos', consumorouter)

//el sitio compilado (si existe project-name/dist) se sirve desde la misma dirección que la API
const sirveSitio = servirFrontend(app)

//si ninguna ruta respondió, 404; y cualquier error que haya quedado sin manejar termina acá
app.use(rutaNoEncontrada)
app.use(manejarErrores)

app.listen(PUERTO,() => {
    console.log(`funka en http://localhost:${PUERTO}`)
    if (sirveSitio) console.log('también sirve el sitio compilado de project-name/dist')
})
