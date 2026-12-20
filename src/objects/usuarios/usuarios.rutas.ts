import { Router } from "express"
import { sanitizeUsuarioInput, findAll,findOne, add,update,patch,deleteUsuario} from "./usuarios.controlador.js"
import { validarId } from "../../shared/sanitizar.js"

export const usuariorouter = Router()

usuariorouter.param("id", validarId)

usuariorouter.get("/", findAll)
usuariorouter.get("/:id", findOne)
usuariorouter.post("/", sanitizeUsuarioInput, add)
usuariorouter.put("/:id", sanitizeUsuarioInput, update)
usuariorouter.patch("/:id", sanitizeUsuarioInput, patch)
usuariorouter.delete("/:id", deleteUsuario)

export default usuariorouter