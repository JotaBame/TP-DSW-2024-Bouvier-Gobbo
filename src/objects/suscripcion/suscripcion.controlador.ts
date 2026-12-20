import { Request, Response, NextFunction } from "express"
import { suscripcionRepositorio } from "./suscripcion.repositorio.js"
import { precioRepositorio } from "../precio/precio.repositorio.js"
import { leerNumero, quitarIndefinidos } from "../../shared/sanitizar.js"
import { esFechaValida, hoy, sumarDias } from "../../shared/fechas.js"
import { DURACION_SUSCRIPCION_DIAS } from "../../shared/constantes.js"

const repositorio = new suscripcionRepositorio()
const precios = new precioRepositorio()

function sanitizeSuscripcionInput(req: Request, res: Response, next: NextFunction) {
  req.body.sanitizedInput = {
    id: req.body.id,
    idUsuario: req.body.idUsuario,
    idCategoria: req.body.idCategoria,
    fechaInicio: req.body.fechaInicio,
    fechaFin: req.body.fechaFin,
    monto: req.body.monto
  }
  quitarIndefinidos(req.body.sanitizedInput)

  const { fechaInicio, fechaFin } = req.body.sanitizedInput
  if ((fechaInicio !== undefined && !esFechaValida(fechaInicio)) || (fechaFin !== undefined && !esFechaValida(fechaFin))) {
    res.status(400).send({ message: 'Las fechas deben tener el formato AAAA-MM-DD' })
    return
  }
  next()
}

// CRUD functions
//filtro opcional: ?idUsuario= para ver las suscripciones de un usuario
async function findAll(req: Request, res: Response) {
  const suscripciones = await repositorio.findAll({ idUsuario: leerNumero(req.query.idUsuario) });
  res.json({ suscripciones });
}

async function findOne(req: Request, res: Response) {
  const suscripcion = await repositorio.findOne({ id: req.params.id });
  if (!suscripcion) {
    res.status(404).send({ message: 'Suscripción no encontrada' });
    return;
  }
  res.json(suscripcion);
}

//CUU Registrar Suscripción: la fecha de fin y el monto los calcula el sistema a partir de la categoría elegida
//el pago se considera aprobado al registrarla (no hay integración con una pasarela de pagos)
async function add(req: Request, res: Response) {
  const { idUsuario, idCategoria } = req.body.sanitizedInput;
  if (idUsuario === undefined || idCategoria === undefined) {
    res.status(400).send({ message: 'Faltan datos obligatorios: idUsuario e idCategoria' });
    return;
  }

  const fechaInicio = req.body.sanitizedInput.fechaInicio ?? hoy();
  //fechaFin es el último día incluido: una suscripción de 30 días que empieza el 1 termina el 30
  const fechaFin = sumarDias(fechaInicio, DURACION_SUSCRIPCION_DIAS - 1);

  const precio = await precios.findVigente(Number(idCategoria), fechaInicio);
  if (!precio) {
    res.status(400).send({ message: 'La categoría no existe o no tiene un precio vigente para esa fecha' });
    return;
  }

  const superpuesta = await repositorio.findSuperpuesta(Number(idUsuario), fechaInicio, fechaFin);
  if (superpuesta) {
    res.status(409).send({ message: `El usuario ya tiene una suscripción del ${superpuesta.fechaInicio} al ${superpuesta.fechaFin}` });
    return;
  }

  const input = { idUsuario, idCategoria, fechaInicio, fechaFin, monto: precio.valor };
  const suscripcion = await repositorio.add(input as any);
  res.status(201).send({ message: 'Suscripción registrada', suscripcion });
}

async function update(req: Request, res: Response) {
  const actual = await repositorio.findOne({ id: req.params.id });
  if (!actual) {
    res.status(404).send({ message: 'Suscripción no encontrada' });
    return;
  }

  //se validan las fechas tal como quedarían después de la modificación
  const input = req.body.sanitizedInput;
  input.id = req.params.id;
  const fechaInicio = input.fechaInicio ?? actual.fechaInicio;
  const fechaFin = input.fechaFin ?? actual.fechaFin;
  if (fechaFin < fechaInicio) {
    res.status(400).send({ message: 'La fecha de fin no puede ser anterior a la de inicio' });
    return;
  }
  const superpuesta = await repositorio.findSuperpuesta(Number(input.idUsuario ?? actual.idUsuario), fechaInicio, fechaFin, actual.id);
  if (superpuesta) {
    res.status(409).send({ message: `El usuario ya tiene una suscripción del ${superpuesta.fechaInicio} al ${superpuesta.fechaFin}` });
    return;
  }

  const suscripcion = await repositorio.update(req.params.id, input);
  res.status(200).send({ message: 'Suscripción actualizada correctamente', data: suscripcion });
}

async function deleteSuscripcion(req: Request, res: Response) {
  const id = req.params.id;
  const suscripcion = await repositorio.delete({ id });
  if (!suscripcion) {
    res.status(404).send({ message: 'Suscripción no encontrada' });
    return;
  }
  res.status(200).send({ message: 'Suscripción borrada exitosamente' });
}

export { sanitizeSuscripcionInput, findAll, findOne, add, update, deleteSuscripcion }
