import express, { Request, Response, NextFunction } from 'express'
 import alimentorouter from './objects/alimentos/alimento.rutas.js'
 import alimentoNutrienterouter from './objects/alimentoNutriente/alimentoNutriente.rutas.js'
import 'reflect-metadata'
import { orm, syncSchema } from './shared/orm.js'
import { RequestContext } from '@mikro-orm/core'
import nutrienterouter from './objects/nutriente/nutriente.rutas.js'

const app = express()
app.use(express.json()) 

//luego de los middlewares base como express

app.use((req, res, next) => {
  RequestContext.create(orm.em, next)
})

// antes de las rutas y middlewares de negocio
  app.use('/api/alimentos', alimentorouter)
  app.use('/api/alimentoNutriente', alimentoNutrienterouter);
  app.use('/api/nutriente', nutrienterouter)


await syncSchema() // never in production

const port = Number(process.env.PORT || 3000);  
app.listen(port ,() => {
    console.log("funka")
})

