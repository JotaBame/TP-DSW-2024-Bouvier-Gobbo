import { Router } from "express"
import { sanitizeAlimentoInput, findAll,findOne, add,update, deleteAlimento, calcularCaloriasConsumo} from "./alimento.controlador.js"
import { validarId } from "../../shared/sanitizar.js"

export const alimentorouter = Router()

alimentorouter.param("id", validarId)

alimentorouter.get("/", findAll)
alimentorouter.post("/calorias", calcularCaloriasConsumo)
alimentorouter.get("/:id", findOne)
alimentorouter.post("/", sanitizeAlimentoInput, add)
alimentorouter.put("/:id", sanitizeAlimentoInput, update)
alimentorouter.patch("/:id", sanitizeAlimentoInput, update)
alimentorouter.delete("/:id", deleteAlimento)

 export default alimentorouter
