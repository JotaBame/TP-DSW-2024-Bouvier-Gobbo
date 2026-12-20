import { Router } from "express"
import { sanitizeAlimentoRecetaInput, findAll, findOne, add, update, deleteAlimentoReceta } from "./alimentoReceta.controlador.js"
import { validarId } from "../../shared/sanitizar.js"

export const alimentoRecetarouter = Router()

alimentoRecetarouter.param("id", validarId)

alimentoRecetarouter.get("/", findAll)
alimentoRecetarouter.get("/:id", findOne)
alimentoRecetarouter.post("/", sanitizeAlimentoRecetaInput, add)
alimentoRecetarouter.put("/:id", sanitizeAlimentoRecetaInput, update)
alimentoRecetarouter.patch("/:id", sanitizeAlimentoRecetaInput, update)
alimentoRecetarouter.delete("/:id", deleteAlimentoReceta)

export default alimentoRecetarouter
