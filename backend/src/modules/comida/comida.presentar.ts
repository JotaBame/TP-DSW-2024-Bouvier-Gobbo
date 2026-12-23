import { CANTIDAD_BASE } from '../alimento/alimento.entity.js';
import { kcalDeAlimento, redondear } from '../calorias/calorias.js';
import type { Comida } from './comida.entity.js';

/** Calorías totales de una comida. Necesita alimentos.alimento cargado. */
export function kcalTotal(comida: Comida): number {
  return comida.alimentos.getItems().reduce((t, ca) => t + kcalDeAlimento(ca.alimento, ca.cantidad), 0);
}

export function presentarComidaResumen(c: Comida) {
  return {
    id: c.id,
    nombre: c.nombre,
    descripcion: c.descripcion ?? null,
    cantidadAlimentos: c.alimentos.length,
    kcal: redondear(kcalTotal(c)),
  };
}

/**
 * Detalle de la comida: cada alimento con sus calorías y el total de cada nutriente.
 * Necesita alimentos.alimento.nutrientes.nutriente cargado.
 */
export function presentarComida(c: Comida) {
  const nutrientes = new Map<number, { id: number; nombre: string; unidadMedida: string; tipo: string; cantidad: number }>();

  const alimentos = c.alimentos.getItems().map((ca) => {
    const a = ca.alimento;
    const proporcion = ca.cantidad / CANTIDAD_BASE[a.unidadMedida];
    for (const an of a.nutrientes.getItems()) {
      const n = an.nutriente;
      const acumulado = nutrientes.get(n.id) ?? { id: n.id, nombre: n.nombre, unidadMedida: n.unidadMedida, tipo: n.tipo, cantidad: 0 };
      acumulado.cantidad += an.cantidadPorBase * proporcion;
      nutrientes.set(n.id, acumulado);
    }
    return {
      alimentoId: a.id,
      nombre: a.nombre,
      marca: a.marca,
      unidadMedida: a.unidadMedida,
      cantidad: ca.cantidad,
      kcal: redondear(kcalDeAlimento(a, ca.cantidad)),
      activo: a.activo,
      esVegano: a.esVegano,
      esVegetariano: a.esVegetariano,
    };
  });

  return {
    ...presentarComidaResumen(c),
    // Una comida es vegana/vegetariana si todos sus alimentos lo son.
    esVegana: alimentos.length > 0 && alimentos.every((a) => a.esVegano),
    esVegetariana: alimentos.length > 0 && alimentos.every((a) => a.esVegetariano),
    alimentos,
    nutrientes: [...nutrientes.values()]
      .map((n) => ({ ...n, cantidad: redondear(n.cantidad, 2) }))
      .sort((x, y) => x.tipo.localeCompare(y.tipo) || x.nombre.localeCompare(y.nombre)),
  };
}
