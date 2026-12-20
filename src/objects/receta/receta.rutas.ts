import { Router } from "express";
import { sanitizeRecetaInput, findAll, findOne, add, update, deleteReceta } from "./receta.controlador.js";
import { validarId } from "../../shared/sanitizar.js";

const router = Router();

router.param("id", validarId);

router.get("/", findAll);
router.get("/:id", findOne);
router.post("/", sanitizeRecetaInput, add);
router.put("/:id", sanitizeRecetaInput, update);
router.patch("/:id", sanitizeRecetaInput, update);
router.delete("/:id", deleteReceta);

export default router;
