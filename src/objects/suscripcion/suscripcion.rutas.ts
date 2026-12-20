import { Router } from "express"
import { sanitizeSuscripcionInput, findAll, findOne, add, update, deleteSuscripcion } from "./suscripcion.controlador.js"
import { validarId } from "../../shared/sanitizar.js"

export const suscripcionrouter = Router()

suscripcionrouter.param("id", validarId)

suscripcionrouter.get("/", findAll)
suscripcionrouter.get("/:id", findOne)
suscripcionrouter.post("/", sanitizeSuscripcionInput, add)
suscripcionrouter.put("/:id", sanitizeSuscripcionInput, update)
suscripcionrouter.patch("/:id", sanitizeSuscripcionInput, update)
suscripcionrouter.delete("/:id", deleteSuscripcion)

export default suscripcionrouter
