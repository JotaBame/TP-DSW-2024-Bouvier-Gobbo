// Datos de la pantalla de inicio del usuario logueado: su dieta, cómo va el día,
// la próxima comida y cuánto lleva con la dieta. Todo en un solo pedido.
import type { Request, Response } from 'express';
import { orm } from '../../shared/db/orm.js';
import { idUsuarioActual } from '../../shared/auth/middlewares.js';
import { horaActual, hoyIso } from '../../shared/fechas.js';
import { zonaHorariaDe } from '../../shared/http/zona-horaria.js';
import { buscarDietaSeleccionada } from '../dieta/dieta.service.js';
import { resumenDelDia } from '../seguimiento/seguimiento.service.js';
import { avanceDeLaDieta, proximaComida } from './inicio.service.js';

export async function resumenInicio(_req: Request, res: Response) {
  const zona = zonaHorariaDe(res.locals);
  const hoy = hoyIso(zona);
  const dieta = await buscarDietaSeleccionada(orm().em, idUsuarioActual(res.locals));

  res.json({
    datos: {
      /** false: todavía no eligió una dieta para seguir (el front lo invita a armar una). */
      tieneDieta: dieta !== null,
      dieta: dieta
        ? { id: dieta.id, objetivoDieta: dieta.objetivoDieta, fechaCreacion: dieta.fechaCreacion, ...avanceDeLaDieta(dieta, hoy) }
        : null,
      hoy: resumenDelDia(dieta, hoy),
      proximaComida: proximaComida(dieta, hoy, horaActual(zona)),
    },
  });
}
