import { Request, Response, NextFunction } from "express"
import { alimentoRepositorio } from "./alimento.repositorio.js"
import { leerNumero, leerTexto, quitarIndefinidos } from "../../shared/sanitizar.js"
import { calcularCalorias, redondearCalorias } from "../../shared/calorias.js"

const repositorio = new alimentoRepositorio()

function sanitizeAlimentoInput(req: Request, res: Response, next: NextFunction) {
  req.body.sanitizedInput = {
    id: req.body.id,
    nombre: req.body.nombre,
    marca: req.body.marca,
    presentacion: req.body.presentacion,
    unidadMedida: req.body.unidadMedida,
    calorias: req.body.calorias
  }
  quitarIndefinidos(req.body.sanitizedInput)
  next()
}

// CRUD functions
//listado con filtros opcionales: ?nombre=&marca=&caloriasMin=&caloriasMax=&idNutriente=&nutrienteMin=
async function findAll(req: Request, res: Response) {
  const alimentos = await repositorio.findAll({
    nombre: leerTexto(req.query.nombre),
    marca: leerTexto(req.query.marca),
    caloriasMin: leerNumero(req.query.caloriasMin),
    caloriasMax: leerNumero(req.query.caloriasMax),
    idNutriente: leerNumero(req.query.idNutriente),
    nutrienteMin: leerNumero(req.query.nutrienteMin)
  });
  res.json({ alimentos });
}

async function findOne(req: Request, res: Response) {
  const alimento = await repositorio.findOne({ id: req.params.id });
  if (!alimento) {
    res.status(404).send({ message: 'Alimento no encontrado' });
    return;
  }
  res.json(alimento);
}

async function add(req: Request, res: Response) {
  const input = req.body.sanitizedInput;
  const alimento = await repositorio.add(input);
  res.status(201).send({ message: 'Alimento creado', alimento });
}

async function update(req: Request, res: Response) {
  req.body.sanitizedInput.id = req.params.id;
  const alimento = await repositorio.update(req.params.id, req.body.sanitizedInput);
  if (!alimento) {
    res.status(404).send({ message: 'Alimento no encontrado' });
    return;
  }
  res.status(200).send({ message: 'Alimento actualizado correctamente', data: alimento });
}

async function deleteAlimento(req: Request, res: Response) {
  const id = req.params.id;
  const alimento = await repositorio.delete({ id });
  if (!alimento) {
    res.status(404).send({ message: 'Alimento no encontrado' });
    return;
  }
  res.status(200).send({ message: 'Alimento borrado exitosamente' });
}

//alcance mínimo: recibe { items: [{ idAlimento, cantidad }] } y devuelve las calorías de cada alimento-cantidad y el total
async function calcularCaloriasConsumo(req: Request, res: Response) {
  const items = req.body?.items;
  const itemsValidos = Array.isArray(items) && items.length > 0 && items.every(
    (item) => Number.isInteger(Number(item?.idAlimento)) && Number(item?.cantidad) > 0
  );
  if (!itemsValidos) {
    res.status(400).send({ message: 'Se espera items: [{ idAlimento, cantidad }] con cantidades mayores a 0' });
    return;
  }

  const ids = items.map((item: any) => Number(item.idAlimento));
  const alimentos = await repositorio.findByIds(ids);
  const idsFaltantes = ids.filter((id: number) => !alimentos.some((a) => a.id === id));
  if (idsFaltantes.length > 0) {
    res.status(404).send({ message: `No existen los alimentos con id: ${idsFaltantes.join(', ')}` });
    return;
  }

  const detalle = items.map((item: any) => {
    const alimento = alimentos.find((a) => a.id === Number(item.idAlimento))!;
    const cantidad = Number(item.cantidad);
    return {
      idAlimento: alimento.id,
      nombre: alimento.nombre,
      marca: alimento.marca,
      unidadMedida: alimento.unidadMedida,
      cantidad,
      calorias: calcularCalorias(alimento.calorias, cantidad)
    };
  });
  const total = redondearCalorias(detalle.reduce((suma: number, item: any) => suma + item.calorias, 0));

  res.json({ detalle, total });
}

export { sanitizeAlimentoInput, findAll, findOne, add, update, deleteAlimento, calcularCaloriasConsumo }
