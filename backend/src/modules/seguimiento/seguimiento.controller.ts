// Caso de uso "Usuario realiza seguimiento".
// El front avisa con una notificación del navegador cuando llega el horario de cada comida;
// el usuario la marca como consumida (cumplido) y ve las calorías que lleva en el día.
// Lo que queda pendiente pasa solo a omitido al día siguiente.
import type { Request, Response } from 'express';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp } from '../../shared/http/errores.js';
import { idUsuarioActual } from '../../shared/auth/middlewares.js';
import { fechaDe, hoyIso } from '../../shared/fechas.js';
import { zonaHorariaDe } from '../../shared/http/zona-horaria.js';
import { Usuario } from '../usuario/usuario.entity.js';
import { necesidadesDeDieta } from '../dieta/dieta.service.js';
import { porcentaje } from '../calorias/calorias.js';
import { EstadoSeguimiento, SeguimientoComida } from './seguimiento-comida.entity.js';
import { prepararSeguimientos, resumenDelDia } from './seguimiento.service.js';

/**
 * Resumen de un día (por defecto, hoy): las comidas con su estado, las calorías y nutrientes consumidos,
 * y las kcalDiarias y los macronutrientes de la dieta que sigue. Antes deja al día los seguimientos.
 */
export async function verDia(_req: Request, res: Response) {
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const hoy = hoyIso(zonaHorariaDe(res.locals));
  const fecha = (res.locals.query as { fecha?: string }).fecha ?? hoy;
  await prepararSeguimientos(em, idUsuario, hoy);

  const resumen = await resumenDelDia(em, idUsuario, fecha);
  const usuario = await em.findOneOrFail(Usuario, idUsuario, { populate: ['dietaActual'] });
  const dieta = usuario.dietaActual ?? null;
  const necesidades = dieta ? await necesidadesDeDieta(em, dieta, hoy) : null;
  const kcalDiarias = necesidades?.kcalDiarias ?? null;
  res.json({
    datos: {
      ...resumen,
      dieta: dieta ? { id: dieta.id, objetivoDieta: dieta.objetivoDieta } : null,
      kcalDiarias,
      macrosDiarios: necesidades?.macrosDiarios ?? null,
      /** Qué parte de las kcalDiarias ya consumió. */
      porcentajeDeKcalDiarias: kcalDiarias ? porcentaje(resumen.caloriasConsumidas, kcalDiarias) : 0,
    },
  });
}

/** Marca una comida de hoy como consumida (cumplido) o la vuelve a pendiente. */
export async function marcar(_req: Request, res: Response) {
  const { seguimientoId } = res.locals.params as { seguimientoId: number };
  const { consumida } = res.locals.body as { consumida: boolean };
  const em = orm().em;
  const hoy = hoyIso(zonaHorariaDe(res.locals));
  // Solo busca entre las dietas del usuario logueado: así nadie puede marcar comidas de otro.
  const seguimiento = await em.findOne(SeguimientoComida, { id: seguimientoId, comidaDieta: { dieta: { usuario: idUsuarioActual(res.locals) } } });
  if (!seguimiento) throw new ErrorHttp(404, 'Esa comida no está en tu seguimiento.');
  if (fechaDe(seguimiento.fechaHora) !== hoy) throw new ErrorHttp(400, 'Solo podés marcar las comidas de hoy.');
  seguimiento.estado = consumida ? EstadoSeguimiento.CUMPLIDO : EstadoSeguimiento.PENDIENTE;
  await em.flush();
  res.json({ datos: { seguimientoId, estado: seguimiento.estado } });
}
