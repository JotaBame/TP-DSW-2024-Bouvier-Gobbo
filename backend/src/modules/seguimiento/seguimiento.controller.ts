// Caso de uso "Usuario realiza seguimiento".
// El front avisa con una notificación del navegador cuando llega el horario de cada comida;
// el usuario la marca como consumida y ve las calorías que lleva en el día.
import type { Request, Response } from 'express';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp } from '../../shared/http/errores.js';
import { idUsuarioActual } from '../../shared/auth/middlewares.js';
import { diaSemanaDe, hoyIso } from '../../shared/fechas.js';
import { zonaHorariaDe } from '../../shared/http/zona-horaria.js';
import { porcentaje, redondear } from '../calorias/calorias.js';
import { kcalTotal, tieneAlimentosDadosDeBaja } from '../comida/comida.presentar.js';
import { ComidaDieta } from '../dieta/comida-dieta.entity.js';
import { buscarDietaSeleccionada } from '../dieta/dieta.service.js';

/** Resumen del día: las comidas de hoy en la dieta seleccionada, cuáles se consumieron y las calorías. */
export async function resumenDelDia(_req: Request, res: Response) {
  const fecha = (res.locals.query as { fecha?: string }).fecha ?? hoyIso(zonaHorariaDe(res.locals));
  const diaSemana = diaSemanaDe(fecha);
  const dieta = await buscarDietaSeleccionada(orm().em, idUsuarioActual(res.locals));

  const comidas = (dieta?.comidas.getItems() ?? [])
    .filter((cd) => cd.diaSemana === diaSemana)
    .sort((a, b) => a.horario.localeCompare(b.horario))
    .map((cd) => ({
      comidaDietaId: cd.id,
      comidaId: cd.comida.id,
      nombre: cd.comida.nombre,
      horario: cd.horario,
      calorias: redondear(kcalTotal(cd.comida)),
      consumida: cd.consumida,
      tieneAlimentosDadosDeBaja: tieneAlimentosDadosDeBaja(cd.comida),
    }));

  const consumidas = comidas.filter((c) => c.consumida);
  // /caloriasDiarias: la suma de las calorías de las comidas del día.
  const caloriasDiarias = comidas.reduce((t, c) => t + c.calorias, 0);
  const caloriasConsumidas = consumidas.reduce((t, c) => t + c.calorias, 0);

  res.json({
    datos: {
      fecha,
      diaSemana,
      dieta: dieta ? { id: dieta.id, objetivoDieta: dieta.objetivoDieta } : null,
      comidas,
      caloriasConsumidas: redondear(caloriasConsumidas),
      caloriasDiarias: redondear(caloriasDiarias),
      comidasConsumidas: consumidas.length,
      comidasDelDia: comidas.length,
      /** Qué parte de las comidas de hoy ya consumió. */
      porcentajeDeComidas: porcentaje(consumidas.length, comidas.length),
      /** Qué parte de las calorías diarias ya consumió. */
      porcentajeDeCalorias: porcentaje(caloriasConsumidas, caloriasDiarias),
    },
  });
}

/** Marca o desmarca una comida de la dieta como consumida. */
export async function marcar(_req: Request, res: Response) {
  const { comidaDietaId } = res.locals.params as { comidaDietaId: number };
  const { consumida } = res.locals.body as { consumida: boolean };
  const em = orm().em;
  // Solo busca entre las dietas del usuario logueado: así nadie puede marcar comidas de otro.
  const comidaDieta = await em.findOne(ComidaDieta, { id: comidaDietaId, dieta: { usuario: idUsuarioActual(res.locals) } });
  if (!comidaDieta) throw new ErrorHttp(404, 'Esa comida no está en tus dietas.');
  comidaDieta.consumida = consumida;
  await em.flush();
  res.json({ datos: { comidaDietaId, consumida } });
}
