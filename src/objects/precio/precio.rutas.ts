import { Router } from "express"
import { sanitizePrecioInput, findAll, findOne, add, update, deletePrecio } from "./precio.controlador.js"
import { validarId } from "../../shared/sanitizar.js"

export const preciorouter = Router()

preciorouter.param("id", validarId)

preciorouter.get("/", findAll)
preciorouter.get("/:id", findOne)
preciorouter.post("/", sanitizePrecioInput, add)
preciorouter.put("/:id", sanitizePrecioInput, update)
preciorouter.patch("/:id", sanitizePrecioInput, update)
preciorouter.delete("/:id", deletePrecio)

export default preciorouter
