import { Request, Response, NextFunction } from "express"
import { consumoRepositorio, ConsumoCompleto } from "./consumo.repositorio.js"
import { objetivoRepositorio } from "../objetivo/objetivo.repositorio.js"
import { usuarioRepositorio } from "../usuarios/usuarios.repositorio.js"
import { Objetivo } from "../objetivo/objetivo.entidad.js"
import { leerNumero, leerTexto, quitarIndefinidos } from "../../shared/sanitizar.js"
import { esFechaValida, hoy, sumarDias } from "../../shared/fechas.js"
import { estimarCaloriasDiarias, redondearCalorias } from "../../shared/calorias.js"
import { DIAS_HISTORIAL_CONSUMO, DIAS_MAXIMOS_HISTORIAL, MOMENTOS_DEL_DIA } from "../../shared/constantes.js"

const repositorio = new consumoRepositorio()
const objetivos = new objetivoRepositorio()
const usuarios = new usuarioRepositorio()

function sanitizeConsumoInput(req: Request, res: Response, next: NextFunction) {
  const { idAlimento, idReceta } = req.body
  const tieneAlimento = idAlimento !== undefined && idAlimento !== null
  const tieneReceta = idReceta !== undefined && idReceta !== null
  if (tieneAlimento && tieneReceta) {
    res.status(400).send({ message: 'Se registra un alimento o una receta, no los dos a la vez' })
    return
  }

  req.body.sanitizedInput = {
    id: req.body.id,
    idUsuario: req.body.idUsuario,
    fecha: req.body.fecha,
    momento: req.body.momento,
    //al elegir uno se borra el otro: así un PATCH puede cambiar un alimento por una receta
    idAlimento: tieneAlimento ? idAlimento : tieneReceta ? null : idAlimento,
    idReceta: tieneReceta ? idReceta : tieneAlimento ? null : idReceta,
    cantidad: req.body.cantidad
  }
  quitarIndefinidos(req.body.sanitizedInput)

  const { fecha, momento } = req.body.sanitizedInput
  if (fecha !== undefined && !esFechaValida(fecha)) {
    res.status(400).send({ message: 'La fecha debe tener el formato AAAA-MM-DD' })
    return
  }
  if (momento !== undefined && !MOMENTOS_DEL_DIA.includes(momento)) {
    res.status(400).send({ message: `El momento debe ser uno de: ${MOMENTOS_DEL_DIA.join(', ')}` })
    return
  }
  next()
}

//lee ?fecha=, ?desde= o ?hasta=; responde 400 y devuelve null si vino una fecha mal escrita
function leerFecha(req: Request, res: Response, nombre: string): string | undefined | null {
  const fecha = leerTexto(req.query[nombre])
  if (fecha !== undefined && !esFechaValida(fecha)) {
    res.status(400).send({ message: `${nombre} debe tener el formato AAAA-MM-DD` })
    return null
  }
  return fecha
}

// ---------- meta de calorías ----------

//el objetivo vigente en una fecha es el que la incluye; si hay varios, el que empezó más tarde
function objetivoVigente(lista: Objetivo[], fecha: string): Objetivo | undefined {
  return lista
    .filter((o) => String(o.fechaInicio).slice(0, 10) <= fecha && String(o.fechaFin).slice(0, 10) >= fecha)
    .sort((a, b) => String(b.fechaInicio).localeCompare(String(a.fechaInicio)))[0]
}

//meta del día: la propia del objetivo, o una estimada con el peso del usuario; sin objetivo vigente no hay meta
function metaDelDia(lista: Objetivo[], peso: number, fecha: string) {
  const objetivo = objetivoVigente(lista, fecha)
  if (!objetivo) return { objetivo: null, metaCalorias: null, origenMeta: null }
  const propia = objetivo.caloriasDiarias !== null && objetivo.caloriasDiarias !== undefined
  return {
    objetivo: { idObjetivo: objetivo.idObjetivo, tipo: objetivo.tipo },
    metaCalorias: propia ? Number(objetivo.caloriasDiarias) : estimarCaloriasDiarias(peso, objetivo.tipo),
    origenMeta: propia ? 'objetivo' : 'estimada',
  }
}

const sumarCalorias = (registros: ConsumoCompleto[]) => redondearCalorias(registros.reduce((suma, r) => suma + r.calorias, 0))

// CRUD functions
//filtros opcionales: ?idUsuario=, ?fecha= (un día) o ?desde= y ?hasta= (un rango)
async function findAll(req: Request, res: Response) {
  const fecha = leerFecha(req, res, 'fecha')
  const desde = leerFecha(req, res, 'desde')
  const hasta = leerFecha(req, res, 'hasta')
  if (fecha === null || desde === null || hasta === null) return
  const consumos = await repositorio.findAll({ idUsuario: leerNumero(req.query.idUsuario), desde: fecha ?? desde, hasta: fecha ?? hasta })
  res.json({ consumos })
}

async function findOne(req: Request, res: Response) {
  const consumo = await repositorio.findOne({ id: req.params.id })
  if (!consumo) {
    res.status(404).send({ message: 'Consumo no encontrado' })
    return
  }
  res.json(consumo)
}

async function add(req: Request, res: Response) {
  const input = req.body.sanitizedInput
  if (input.idAlimento === undefined && input.idReceta === undefined) {
    res.status(400).send({ message: 'Falta el alimento o la receta que se comió' })
    return
  }
  //si no se indica la fecha, se anota en el día de hoy
  input.fecha = input.fecha ?? hoy()
  const consumo = await repositorio.add(input)
  res.status(201).send({ message: 'Consumo registrado', consumo })
}

async function update(req: Request, res: Response) {
  if (Object.keys(req.body.sanitizedInput).length === 0) {
    res.status(400).send({ message: 'No se mandó ningún dato para actualizar' })
    return
  }
  req.body.sanitizedInput.id = req.params.id
  const consumo = await repositorio.update(req.params.id, req.body.sanitizedInput)
  if (!consumo) {
    res.status(404).send({ message: 'Consumo no encontrado' })
    return
  }
  res.status(200).send({ message: 'Consumo actualizado correctamente', data: consumo })
}

async function deleteConsumo(req: Request, res: Response) {
  const consumo = await repositorio.delete({ id: req.params.id })
  if (!consumo) {
    res.status(404).send({ message: 'Consumo no encontrado' })
    return
  }
  res.status(200).send({ message: 'Consumo borrado exitosamente' })
}

// ---------- resúmenes del diario ----------

//lee ?idUsuario= y busca al usuario; responde 400 o 404 y devuelve undefined si no se puede
async function leerUsuario(req: Request, res: Response) {
  const idUsuario = leerNumero(req.query.idUsuario)
  if (idUsuario === undefined) {
    res.status(400).send({ message: 'Falta el parámetro idUsuario' })
    return undefined
  }
  const usuario = await usuarios.findOne({ id: String(idUsuario) })
  if (!usuario) {
    res.status(404).send({ message: 'Usuario no encontrado' })
    return undefined
  }
  return usuario
}

//GET /dia?idUsuario=&fecha= : lo que comió el usuario ese día agrupado por momento, el total y la meta de su objetivo
async function resumenDelDia(req: Request, res: Response) {
  const fechaPedida = leerFecha(req, res, 'fecha')
  if (fechaPedida === null) return
  const usuario = await leerUsuario(req, res)
  if (!usuario) return
  const fecha = fechaPedida ?? hoy()

  const registros = await repositorio.findAll({ idUsuario: usuario.id, desde: fecha, hasta: fecha })
  const listaObjetivos = (await objetivos.findAll({ idUsuario: usuario.id })) ?? []
  const meta = metaDelDia(listaObjetivos, usuario.peso, fecha)
  const consumidas = sumarCalorias(registros)

  res.json({
    fecha,
    ...meta,
    consumidas,
    restantes: meta.metaCalorias === null ? null : redondearCalorias(meta.metaCalorias - consumidas),
    momentos: MOMENTOS_DEL_DIA.map((momento) => {
      const delMomento = registros.filter((r) => r.momento === momento)
      return { momento, calorias: sumarCalorias(delMomento), registros: delMomento }
    }),
  })
}

//GET /historial?idUsuario=&hasta=&dias= : calorías consumidas y meta de cada uno de los últimos días (incluye los días vacíos)
async function historial(req: Request, res: Response) {
  const hastaPedido = leerFecha(req, res, 'hasta')
  if (hastaPedido === null) return
  const dias = leerNumero(req.query.dias) ?? DIAS_HISTORIAL_CONSUMO
  if (!Number.isInteger(dias) || dias < 1 || dias > DIAS_MAXIMOS_HISTORIAL) {
    res.status(400).send({ message: `dias debe ser un número entero entre 1 y ${DIAS_MAXIMOS_HISTORIAL}` })
    return
  }
  const usuario = await leerUsuario(req, res)
  if (!usuario) return

  const hasta = hastaPedido ?? hoy()
  const desde = sumarDias(hasta, -(dias - 1))
  const registros = await repositorio.findAll({ idUsuario: usuario.id, desde, hasta })
  const listaObjetivos = (await objetivos.findAll({ idUsuario: usuario.id })) ?? []

  const historialDias = Array.from({ length: dias }, (_, indice) => {
    const fecha = sumarDias(desde, indice)
    const delDia = registros.filter((r) => r.fecha === fecha)
    const { metaCalorias } = metaDelDia(listaObjetivos, usuario.peso, fecha)
    return { fecha, calorias: sumarCalorias(delDia), registros: delDia.length, metaCalorias }
  })
  res.json({ desde, hasta, dias: historialDias })
}

export { sanitizeConsumoInput, findAll, findOne, add, update, deleteConsumo, resumenDelDia, historial }
