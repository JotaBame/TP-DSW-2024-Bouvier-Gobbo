// Lógica de SeguimientoComida:
//  - prepararSeguimientos: cuando el usuario usa la app (con la zona horaria de su navegador),
//    pasa a omitido lo que quedó pendiente de días anteriores y crea los pendientes que falten hasta hoy.
//  - borrarSeguimientosViejos: lo corre el servidor una vez por día para todos los usuarios.
//  - pedirConfirmacion: antes de un cambio que altera días ya consumidos.
import type { EntityManager, FilterQuery } from '@mikro-orm/core';
import { ErrorHttp } from '../../shared/http/errores.js';
import { diaSemanaDe, fechaDe, fechaHoraLocal, sumarDias } from '../../shared/fechas.js';
import { porcentaje, redondear } from '../calorias/calorias.js';
import { kcalTotal, listarNutrientes, sumarNutrientes, tieneAlimentosDadosDeBaja, POPULATE_COMIDA } from '../comida/comida.presentar.js';
import { Usuario } from '../usuario/usuario.entity.js';
import type { ComidaDieta } from '../dieta/comida-dieta.entity.js';
import { EstadoSeguimiento, SeguimientoComida } from './seguimiento-comida.entity.js';
import type { RespuestaResumenDelDia } from './seguimiento.docs.js';

/** Los seguimientos se borran a los 3 meses. */
export const MESES_A_GUARDAR = 3;

/** Si el usuario no abrió la app por mucho tiempo, se completan como mucho estos días hacia atrás. */
const DIAS_MAXIMOS_A_COMPLETAR = 92;

/** Seguimientos de las dietas de un usuario. */
const delUsuario = (idUsuario: number) => ({ comidaDieta: { dieta: { usuario: idUsuario } } });

/**
 * Deja al día los seguimientos del usuario, siendo "hoy" el día en su zona horaria:
 *  1. Lo que quedó pendiente de días anteriores pasa a omitido.
 *  2. Crea los seguimientos que falten de la dieta que sigue, desde el último día que tiene hasta hoy:
 *     los de días anteriores ya como omitidos, los de hoy en pendiente.
 */
export async function prepararSeguimientos(em: EntityManager, idUsuario: number, hoy: string): Promise<void> {
  const inicioDeHoy = fechaHoraLocal(hoy);
  const vencidos = await em.find(SeguimientoComida, { ...delUsuario(idUsuario), estado: EstadoSeguimiento.PENDIENTE, fechaHora: { $lt: inicioDeHoy } });
  for (const s of vencidos) s.estado = EstadoSeguimiento.OMITIDO;

  const usuario = await em.findOneOrFail(Usuario, idUsuario, { populate: ['dietaActual.comidas'] });
  const comidas = usuario.dietaActual?.comidas.getItems() ?? [];
  if (comidas.length > 0) await completarDias(em, idUsuario, comidas, hoy);
  await em.flush();
}

async function completarDias(em: EntityManager, idUsuario: number, comidas: ComidaDieta[], hoy: string) {
  const ultimo = await em.findOne(SeguimientoComida, { ...delUsuario(idUsuario), fechaHora: { $lt: fechaHoraLocal(hoy) } }, { orderBy: { fechaHora: 'desc' } });
  const limite = sumarDias(hoy, -DIAS_MAXIMOS_A_COMPLETAR);
  let desde = ultimo ? sumarDias(fechaDe(ultimo.fechaHora), 1) : hoy;
  if (desde < limite) desde = limite;

  const existentes = await em.find(SeguimientoComida, {
    comidaDieta: { $in: comidas },
    fechaHora: { $gte: fechaHoraLocal(desde), $lt: fechaHoraLocal(sumarDias(hoy, 1)) },
  });
  const yaEstan = new Set(existentes.map((s) => `${s.comidaDieta.id}|${s.fechaHora.toISOString()}`));

  for (let fecha = desde; fecha <= hoy; fecha = sumarDias(fecha, 1)) {
    const diaSemana = diaSemanaDe(fecha);
    for (const cd of comidas.filter((c) => c.diaSemana === diaSemana)) {
      const fechaHora = fechaHoraLocal(fecha, cd.horario);
      if (yaEstan.has(`${cd.id}|${fechaHora.toISOString()}`)) continue;
      const estado = fecha < hoy ? EstadoSeguimiento.OMITIDO : EstadoSeguimiento.PENDIENTE;
      em.create(SeguimientoComida, { comidaDieta: cd, fechaHora, diaSemana: cd.diaSemana, horario: cd.horario, estado });
    }
  }
}

/** Borra los pendientes de hoy de esas comidas de la dieta (los cumplidos se quedan). */
export async function quitarPendientesDeHoy(em: EntityManager, comidaDieta: FilterQuery<ComidaDieta>, hoy: string): Promise<void> {
  const pendientes = await em.find(SeguimientoComida, {
    comidaDieta,
    estado: EstadoSeguimiento.PENDIENTE,
    fechaHora: { $gte: fechaHoraLocal(hoy), $lt: fechaHoraLocal(sumarDias(hoy, 1)) },
  });
  if (pendientes.length) await em.nativeDelete(SeguimientoComida, { id: { $in: pendientes.map((s) => s.id) } });
  for (const s of pendientes) em.getUnitOfWork().unsetIdentity(s);
}

/** Borra los seguimientos de más de 3 meses, de todos los usuarios. Devuelve cuántos borró. */
export function borrarSeguimientosViejos(em: EntityManager, ahora = new Date()): Promise<number> {
  const limite = new Date(ahora);
  limite.setUTCMonth(limite.getUTCMonth() - MESES_A_GUARDAR);
  return em.nativeDelete(SeguimientoComida, { fechaHora: { $lt: limite } });
}

/** En cuántos días esas comidas de la dieta ya figuran como consumidas. */
export async function diasConsumidos(em: EntityManager, comidaDieta: FilterQuery<ComidaDieta>): Promise<number> {
  return em.count(SeguimientoComida, { comidaDieta, estado: EstadoSeguimiento.CUMPLIDO });
}

/**
 * Antes de guardar un cambio que altera datos ya consumidos: si hay alguno y no vino ?confirmar=true,
 * responde 409 con el aviso. El front se lo muestra al usuario y, si acepta, repite el pedido confirmando.
 */
export function pedirConfirmacion(consumidos: number, confirmar: boolean | undefined, aviso: string): void {
  if (consumidos > 0 && !confirmar) {
    throw new ErrorHttp(409, aviso, { requiereConfirmacion: true });
  }
}

/**
 * Resumen de un día: sus comidas con su estado, las calorías consumidas (las cumplidas),
 * las de todo el día y los nutrientes consumidos. Se calcula con las comidas como están hoy.
 */
export async function resumenDelDia(em: EntityManager, idUsuario: number, fecha: string): Promise<RespuestaResumenDelDia> {
  const seguimientos = await em.find(
    SeguimientoComida,
    { ...delUsuario(idUsuario), fechaHora: { $gte: fechaHoraLocal(fecha), $lt: fechaHoraLocal(sumarDias(fecha, 1)) } },
    { populate: POPULATE_COMIDA.map((p) => `comidaDieta.comida.${p}` as const), orderBy: { fechaHora: 'asc', id: 'asc' } },
  );

  const comidas = seguimientos.map((s) => {
    const comida = s.comidaDieta.comida;
    return {
      seguimientoId: s.id,
      comidaDietaId: s.comidaDieta.id,
      comidaId: comida.id,
      nombre: comida.nombre,
      horario: s.horario,
      estado: s.estado,
      calorias: redondear(kcalTotal(comida)),
      tieneAlimentosDadosDeBaja: tieneAlimentosDadosDeBaja(comida),
    };
  });

  const cumplidos = seguimientos.filter((s) => s.estado === EstadoSeguimiento.CUMPLIDO);
  const nutrientes = new Map();
  for (const s of cumplidos) sumarNutrientes(s.comidaDieta.comida, nutrientes);
  const caloriasConsumidas = comidas.filter((c) => c.estado === EstadoSeguimiento.CUMPLIDO).reduce((t, c) => t + c.calorias, 0);
  const caloriasDelDia = comidas.reduce((t, c) => t + c.calorias, 0);

  return {
    fecha,
    diaSemana: diaSemanaDe(fecha),
    comidas,
    caloriasConsumidas,
    caloriasDelDia,
    nutrientesConsumidos: listarNutrientes(nutrientes),
    comidasConsumidas: cumplidos.length,
    comidasDelDia: comidas.length,
    /** Qué parte de las comidas del día ya consumió. */
    porcentajeDeComidas: porcentaje(cumplidos.length, comidas.length),
    /** Qué parte de las calorías del día ya consumió. */
    porcentajeDeCalorias: porcentaje(caloriasConsumidas, caloriasDelDia),
  };
}
