import { Request, Response ,NextFunction } from "express"
import { objetivoRepositorio } from "./objetivo.repositorio.js"
import { leerNumero, quitarIndefinidos } from "../../shared/sanitizar.js"
import { TIPOS_OBJETIVO } from "../../shared/constantes.js"
import { esFechaValida } from "../../shared/fechas.js"


const repositorio = new objetivoRepositorio()

function sanitizeObjetivoInput(req: Request, res:Response, next:NextFunction){
  //las fechas llegan como texto 'AAAA-MM-DD'; si vienen mal formadas se rechazan antes de convertirlas a Date
  const fechaInvalida = [req.body.fechaInicio, req.body.fechaFin].some((fecha) => fecha && !esFechaValida(fecha))
  if (fechaInvalida) {
    res.status(400).send({ message: 'Las fechas deben tener el formato AAAA-MM-DD' })
    return
  }

  req.body.sanitizedInput = {
    idObjetivo: req.body.idObjetivo,
    idUsuario: req.body.idUsuario,
    tipo: req.body.tipo,
    pesoDeseado: req.body.pesoDeseado,
    fechaInicio: req.body.fechaInicio ? new Date(req.body.fechaInicio) : undefined,
    fechaFin: req.body.fechaFin ? new Date(req.body.fechaFin) : undefined,
    //si no viene (ej: un PATCH) queda undefined y no se tocan las recetas ya elegidas
    recetasObjetivo: Array.isArray(req.body.recetasObjetivo) ? req.body.recetasObjetivo : undefined,
    //opcional: null o vacío borra la meta propia y el diario vuelve a usar la estimada
    caloriasDiarias: req.body.caloriasDiarias === '' ? null : req.body.caloriasDiarias
  }
  quitarIndefinidos(req.body.sanitizedInput)

  if (req.body.sanitizedInput.tipo !== undefined && !TIPOS_OBJETIVO.includes(req.body.sanitizedInput.tipo)) {
    res.status(400).send({ message: `El tipo de objetivo debe ser uno de: ${TIPOS_OBJETIVO.join(', ')}` })
    return
  }
  next()
}

//filtro opcional: ?idUsuario= para traer solo los objetivos de un usuario
async function findAll(req: Request, res: Response) {
    const objetivos = await repositorio.findAll({ idUsuario: leerNumero(req.query.idUsuario) });
    res.json({ objetivos });
}

async function findOne(req: Request, res: Response) {
  const objetivo = await repositorio.findOne({ id:req.params.id });
  if (!objetivo) {
    res.status(404).send({ message: 'Objetivo no encontrado' });
    return;
  }

  res.json(objetivo);
}

async function add(req: Request, res: Response) {
    const input = req.body.sanitizedInput;
    const objetivo = await repositorio.add(input);
    res.status(201).send({ message: 'Objetivo creado', objetivo });
}

async function update(req: Request, res: Response) {
  const input = req.body.sanitizedInput;
  input.idObjetivo = Number.parseInt(req.params.id);
  const objetivo = await repositorio.update(req.params.id, input);

  if (!objetivo) {
    res.status(404).send({ message: 'Objetivo no encontrado' });
    return;
  }

  res.status(200).send({ message: 'Objetivo actualizado correctamente', data: objetivo });
}


async function deleteObjetivo(req: Request, res: Response) {
  const objetivo = await repositorio.delete({ id: req.params.id });

  if (!objetivo) {
    res.status(404).send({ message: 'Objetivo no encontrado' });
    return;
  }

  res.status(200).send({ message: 'Objetivo eliminado correctamente' });
}

export { sanitizeObjetivoInput, findAll, findOne, add, update, deleteObjetivo };
 