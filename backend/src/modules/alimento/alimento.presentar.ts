import { cantidadPorPorcion, kcalPorPorcion, redondear } from '../calorias/calorias.js';
import type { Alimento } from './alimento.entity.js';
import type { RespuestaAlimento, RespuestaAlimentoResumen } from './alimento.docs.js';

/** Datos para el listado (sin nutrientes). Necesita a.tipoAlimento cargado. */
export function presentarAlimentoResumen(a: Alimento): RespuestaAlimentoResumen {
  const t = a.tipoAlimento;
  return {
    id: a.id,
    tipoAlimentoId: t.id,
    nombre: t.nombre,
    variedad: a.variedad,
    unidadMedida: t.unidadMedida,
    porcionReferencia: t.porcionReferencia,
    kcalPor100g: a.kcalPor100g,
    kcalPorPorcion: redondear(kcalPorPorcion(a)),
    esVegetariano: t.esVegetariano,
    esVegano: t.esVegano,
    /** Activo solo si él y su tipo lo están. */
    activo: a.activo && t.activo,
  };
}

/** Detalle con su valor nutricional. Necesita a.tipoAlimento y a.nutrientes.nutriente cargados. */
export function presentarAlimento(a: Alimento): RespuestaAlimento {
  return {
    ...presentarAlimentoResumen(a),
    nutrientes: a.nutrientes
      .getItems()
      .map((na) => ({
        id: na.nutriente.id,
        nombre: na.nutriente.nombre,
        unidadMedida: na.nutriente.unidadMedida,
        tipo: na.nutriente.tipo,
        cantidadPor100g: na.cantidadPor100g,
        cantidadPorPorcion: redondear(cantidadPorPorcion(na.cantidadPor100g, a.tipoAlimento), 2),
      }))
      .sort((x, y) => x.tipo.localeCompare(y.tipo) || x.nombre.localeCompare(y.nombre)),
  };
}
