// Pone al día la unidad y la porción de un tipo de alimento que ya estaba en la base,
// para que correr el seeder sobre una base vieja deje las porciones nuevas sin borrar nada.
import type { EntityManager } from '@mikro-orm/core';
import { TipoAlimento, UnidadAlimento } from '../modules/tipo-alimento/tipo-alimento.entity.js';
import { AlimentoComida } from '../modules/comida/alimento-comida.entity.js';

/**
 * Cambia la unidad y la porción de `tipo` a las de los datos.
 * Si alguna comida ya usa ese tipo y el cambio movería sus calorías (otra unidad, o la porción de un tipo
 * que va por unidad), lo deja como está y avisa: las cantidades guardadas se cargaron con la medida vieja.
 * Devuelve si el tipo quedó medido en la unidad de los datos.
 */
export async function actualizarMedida(
  em: EntityManager,
  tipo: TipoAlimento,
  unidadMedida: UnidadAlimento,
  porcionReferencia: number,
): Promise<boolean> {
  const cambiaUnidad = tipo.unidadMedida !== unidadMedida;
  const cambiaPorcion = Number(tipo.porcionReferencia) !== porcionReferencia;
  if (!cambiaUnidad && !cambiaPorcion) return true;

  const mueveCalorias = cambiaUnidad || unidadMedida === UnidadAlimento.UNIDAD;
  if (mueveCalorias && (await em.count(AlimentoComida, { alimento: { tipoAlimento: tipo } })) > 0) {
    console.warn(
      `"${tipo.nombre}" quedó medido como estaba (${tipo.unidadMedida}, porción ${tipo.porcionReferencia}) ` +
        `y no como ${unidadMedida}, porción ${porcionReferencia}: ya hay comidas que lo usan.`,
    );
    return !cambiaUnidad;
  }
  tipo.unidadMedida = unidadMedida;
  tipo.porcionReferencia = porcionReferencia;
  return true;
}
