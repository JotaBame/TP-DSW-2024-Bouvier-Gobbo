import { CANTIDAD_BASE } from '../alimento/alimento.entity.js';
import { kcalDeAlimento, redondear } from '../calorias/calorias.js';
import type { Comida } from './comida.entity.js';

/** Calorías totales de una comida. Necesita alimentos.alimento cargado. */
export function kcalTotal(comida: Comida): number {
  return comida.alimentos.getItems().reduce((t, ac) => t + kcalDeAlimento(ac.alimento, ac.cantidadUnidad), 0);
}

/** true si algún alimento de la comida fue dado de baja: hay que avisar al usuario que lo reemplace. */
export const tieneAlimentosDadosDeBaja = (c: Comida) => c.alimentos.getItems().some((ac) => !ac.alimento.activo);

export function presentarComidaResumen(c: Comida) {
  return {
    id: c.id,
    nombre: c.nombre,
    descripcion: c.descripcion,
    cantidadAlimentos: c.alimentos.length,
    calorias: redondear(kcalTotal(c)),
    tieneAlimentosDadosDeBaja: tieneAlimentosDadosDeBaja(c),
  };
}

/**
 * Detalle de la comida: cada alimento con sus calorías y el total de cada nutriente.
 * Necesita alimentos.alimento.nutrientes.nutriente cargado.
 */
export function presentarComida(c: Comida) {
  const nutrientes = new Map<number, { id: number; nombre: string; unidadMedida: string; tipo: string; cantidad: number }>();

  const alimentos = c.alimentos.getItems().map((ac) => {
    const a = ac.alimento;
    const proporcion = ac.cantidadUnidad / CANTIDAD_BASE[a.unidadMedida];
    for (const an of a.nutrientes.getItems()) {
      const n = an.nutriente;
      const acumulado = nutrientes.get(n.id) ?? { id: n.id, nombre: n.nombre, unidadMedida: n.unidadMedida, tipo: n.tipo, cantidad: 0 };
      acumulado.cantidad += an.cantidadCada100g * proporcion;
      nutrientes.set(n.id, acumulado);
    }
    return {
      alimentoId: a.id,
      nombre: a.nombre,
      marca: a.marca,
      unidadMedida: a.unidadMedida,
      cantidadUnidad: ac.cantidadUnidad,
      calorias: redondear(kcalDeAlimento(a, ac.cantidadUnidad)),
      activo: a.activo,
      esVegano: a.esVegano,
      esVegetariano: a.esVegetariano,
    };
  });

  return {
    ...presentarComidaResumen(c),
    // Una comida es vegana o vegetariana si todos sus alimentos lo son (sirve para filtrar).
    esVegana: alimentos.length > 0 && alimentos.every((a) => a.esVegano),
    esVegetariana: alimentos.length > 0 && alimentos.every((a) => a.esVegetariano),
    alimentos,
    nutrientes: [...nutrientes.values()]
      .map((n) => ({ ...n, cantidad: redondear(n.cantidad, 2) }))
      .sort((x, y) => x.tipo.localeCompare(y.tipo) || x.nombre.localeCompare(y.nombre)),
  };
}
