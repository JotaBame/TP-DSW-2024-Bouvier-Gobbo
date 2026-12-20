import { Router } from "express"
import { sanitizeConsumoInput, findAll, findOne, add, update, deleteConsumo, resumenDelDia, historial } from "./consumo.controlador.js"
import { validarId } from "../../shared/sanitizar.js"

export const consumorouter = Router()

consumorouter.param("id", validarId)

//resúmenes del diario (van antes de "/:id" para que no se tomen como un id)
consumorouter.get("/dia", resumenDelDia)
consumorouter.get("/historial", historial)

consumorouter.get("/", findAll)
consumorouter.get("/:id", findOne)
consumorouter.post("/", sanitizeConsumoInput, add)
consumorouter.put("/:id", sanitizeConsumoInput, update)
consumorouter.patch("/:id", sanitizeConsumoInput, update)
consumorouter.delete("/:id", deleteConsumo)

export default consumorouter
