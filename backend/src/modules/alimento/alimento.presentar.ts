import { CANTIDAD_BASE, type Alimento } from './alimento.entity.js';

/** Datos para el listado (sin nutrientes). */
export function presentarAlimentoResumen(a: Alimento) {
  return {
    id: a.id,
    nombre: a.nombre,
    marca: a.marca,
    unidadMedida: a.unidadMedida,
    cantidadBase: CANTIDAD_BASE[a.unidadMedida],
    kcalCada100g: a.kcalCada100g,
    esVegetariano: a.esVegetariano,
    esVegano: a.esVegano,
    activo: a.activo,
  };
}

/** Detalle: también los nutrientes. Necesita a.nutrientes cargado (populate). */
export function presentarAlimento(a: Alimento) {
  return {
    ...presentarAlimentoResumen(a),
    nutrientes: a.nutrientes
      .getItems()
      .map((an) => ({
        id: an.nutriente.id,
        nombre: an.nutriente.nombre,
        unidadMedida: an.nutriente.unidadMedida,
        tipo: an.nutriente.tipo,
        cantidadCada100g: an.cantidadCada100g,
      }))
      .sort((x, y) => x.tipo.localeCompare(y.tipo) || x.nombre.localeCompare(y.nombre)),
  };
}
