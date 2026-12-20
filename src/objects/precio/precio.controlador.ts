import { Request, Response, NextFunction } from "express"
import { precioRepositorio } from "./precio.repositorio.js"
import { leerNumero, quitarIndefinidos } from "../../shared/sanitizar.js"
import { esFechaValida, hoy } from "../../shared/fechas.js"

const repositorio = new precioRepositorio()

function sanitizePrecioInput(req: Request, res: Response, next: NextFunction) {
  req.body.sanitizedInput = {
    id: req.body.id,
    idCategoria: req.body.idCategoria,
    valor: req.body.valor,
    fechaDesde: req.body.fechaDesde
  }
  quitarIndefinidos(req.body.sanitizedInput)

  if (req.body.sanitizedInput.fechaDesde !== undefined && !esFechaValida(req.body.sanitizedInput.fechaDesde)) {
    res.status(400).send({ message: 'fechaDesde debe tener el formato AAAA-MM-DD' })
    return
  }
  next()
}

// CRUD functions
//filtro opcional: ?idCategoria= para ver el historial de precios de una categoría
async function findAll(req: Request, res: Response) {
  const precios = await repositorio.findAll({ idCategoria: leerNumero(req.query.idCategoria) });
  res.json({ precios });
}

async function findOne(req: Request, res: Response) {
  const precio = await repositorio.findOne({ id: req.params.id });
  if (!precio) {
    res.status(404).send({ message: 'Precio no encontrado' });
    return;
  }
  res.json(precio);
}

async function add(req: Request, res: Response) {
  const input = req.body.sanitizedInput;
  //si no se indica desde cuándo rige, rige desde hoy
  input.fechaDesde = input.fechaDesde ?? hoy();
  const precio = await repositorio.add(input);
  res.status(201).send({ message: 'Precio creado', precio });
}

async function update(req: Request, res: Response) {
  req.body.sanitizedInput.id = req.params.id;
  const precio = await repositorio.update(req.params.id, req.body.sanitizedInput);
  if (!precio) {
    res.status(404).send({ message: 'Precio no encontrado' });
    return;
  }
  res.status(200).send({ message: 'Precio actualizado correctamente', data: precio });
}

async function deletePrecio(req: Request, res: Response) {
  const id = req.params.id;
  const precio = await repositorio.delete({ id });
  if (!precio) {
    res.status(404).send({ message: 'Precio no encontrado' });
    return;
  }
  res.status(200).send({ message: 'Precio borrado exitosamente' });
}

export { sanitizePrecioInput, findAll, findOne, add, update, deletePrecio }
