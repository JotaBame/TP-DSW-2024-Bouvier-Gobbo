// Pone al día la unidad y la porción de un tipo de alimento que ya estaba en la base,
// para que correr el seeder sobre una base vieja deje las porciones nuevas sin borrar nada.
import type { EntityManager } from '@mikro-orm/core';
import { TipoAlimento, UnidadAlimento } from '../modules/tipo-alimento/tipo-alimento.entity.js';
import { AlimentoComida } from '../modules/comida/alimento-comida.entity.js';

/**
 * Por cuánto se multiplica la cantidad guardada en una comida para que sus calorías no cambien.
 * En gramos o mililitros, la cantidad ya es lo que se come; por unidad, cada unidad pesa la porción (ver calorias.ts).
 */
export function factorCantidad(unidadVieja: UnidadAlimento, porcionVieja: number, unidadNueva: UnidadAlimento, porcionNueva: number): number {
  const gramosPorCantidadVieja = unidadVieja === UnidadAlimento.UNIDAD ? porcionVieja : 1;
  const gramosPorCantidadNueva = unidadNueva === UnidadAlimento.UNIDAD ? porcionNueva : 1;
  return gramosPorCantidadVieja / gramosPorCantidadNueva;
}

/**
 * Cambia la unidad y la porción de `tipo` a las de los datos. Si alguna comida ya usa ese tipo y el cambio movería
 * sus calorías (pasar de gramos a unidades, o cambiar el peso de una unidad), convierte la cantidad guardada para que
 * la comida siga sumando lo mismo: 120 g de banana pasan a 0,92 unidades de 130 g.
 */
export async function actualizarMedida(
  em: EntityManager,
  tipo: TipoAlimento,
  unidadMedida: UnidadAlimento,
  porcionReferencia: number,
): Promise<void> {
  const porcionVieja = Number(tipo.porcionReferencia);
  if (tipo.unidadMedida === unidadMedida && porcionVieja === porcionReferencia) return;

  const factor = factorCantidad(tipo.unidadMedida, porcionVieja, unidadMedida, porcionReferencia);
  if (factor !== 1) {
    const usos = await em.find(AlimentoComida, { alimento: { tipoAlimento: tipo } });
    for (const uso of usos) {
      uso.cantidadAlimento = Math.max(0.01, Math.round(Number(uso.cantidadAlimento) * factor * 100) / 100);
    }
    if (usos.length) {
      console.warn(`"${tipo.nombre}" pasa a ${unidadMedida} (porción ${porcionReferencia}): se convirtió la cantidad en ${usos.length} comidas, que suman las mismas calorías.`);
    }
  }
  tipo.unidadMedida = unidadMedida;
  tipo.porcionReferencia = porcionReferencia;
}
