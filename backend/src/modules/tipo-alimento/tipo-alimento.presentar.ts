import type { TipoAlimento } from './tipo-alimento.entity.js';
import type { RespuestaTipoAlimento, RespuestaTipoAlimentoConVariedades } from './tipo-alimento.docs.js';

export function presentarTipoAlimentoResumen(t: TipoAlimento): RespuestaTipoAlimento {
  return {
    id: t.id,
    nombre: t.nombre,
    unidadMedida: t.unidadMedida,
    porcionReferencia: t.porcionReferencia,
    esVegetariano: t.esVegetariano,
    esVegano: t.esVegano,
    activo: t.activo,
  };
}

/** Con sus variedades. Necesita t.alimentos cargado. */
export function presentarTipoAlimento(t: TipoAlimento): RespuestaTipoAlimentoConVariedades {
  return {
    ...presentarTipoAlimentoResumen(t),
    alimentos: t.alimentos
      .getItems()
      .map((a) => ({ id: a.id, variedad: a.variedad, kcalPor100g: a.kcalPor100g, activo: a.activo }))
      .sort((x, y) => x.variedad.localeCompare(y.variedad)),
  };
}
