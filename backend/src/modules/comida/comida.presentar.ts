import { codigoDeComida } from '../../shared/codigo-compartir.js';
import { kcalDeAlimento, nutrienteDeAlimento, redondear } from '../calorias/calorias.js';
import type { Comida } from './comida.entity.js';
import type { RespuestaComida, RespuestaComidaResumen, RespuestaNutrienteSumado } from './comida.docs.js';

/** Calorías totales de una comida. Necesita alimentos.alimento.tipoAlimento cargado. */
export function kcalTotal(comida: Comida): number {
  return comida.alimentos.getItems().reduce((t, ac) => t + kcalDeAlimento(ac.alimento, ac.cantidadAlimento), 0);
}

/** Suma los nutrientes de una comida en "acumulados". Necesita alimentos.alimento.{tipoAlimento,nutrientes.nutriente}. */
export function sumarNutrientes(comida: Comida, acumulados = new Map<number, RespuestaNutrienteSumado>()) {
  for (const ac of comida.alimentos.getItems()) {
    for (const na of ac.alimento.nutrientes.getItems()) {
      const n = na.nutriente;
      const actual = acumulados.get(n.id) ?? { id: n.id, nombre: n.nombre, unidadMedida: n.unidadMedida, tipo: n.tipo, cantidad: 0 };
      actual.cantidad += nutrienteDeAlimento(na.cantidadPor100g, ac.alimento, ac.cantidadAlimento);
      acumulados.set(n.id, actual);
    }
  }
  return acumulados;
}

/** Los nutrientes sumados, redondeados y ordenados (macro primero). */
export function listarNutrientes(acumulados: Map<number, RespuestaNutrienteSumado>): RespuestaNutrienteSumado[] {
  return [...acumulados.values()]
    .map((n) => ({ ...n, cantidad: redondear(n.cantidad, 2) }))
    .sort((x, y) => x.tipo.localeCompare(y.tipo) || x.nombre.localeCompare(y.nombre));
}

/** Un alimento dado de baja (o de un tipo dado de baja): se le sugiere al usuario cambiarlo. */
export const tieneAlimentosDadosDeBaja = (c: Comida) =>
  c.alimentos.getItems().some((ac) => !ac.alimento.activo || !ac.alimento.tipoAlimento.activo);

/** Algún alimento que el admin cambió y que el usuario todavía no vio (se limpia al abrir la comida). */
export const tieneAlimentosModificados = (c: Comida) => c.alimentos.getItems().some((ac) => ac.alimentoModificado);

/** Vegana o vegetariana si todos sus alimentos lo son (y tiene al menos uno). */
export function clasificar(c: Comida) {
  const tipos = c.alimentos.getItems().map((ac) => ac.alimento.tipoAlimento);
  return {
    esVegana: tipos.length > 0 && tipos.every((t) => t.esVegano),
    esVegetariana: tipos.length > 0 && tipos.every((t) => t.esVegetariano),
  };
}

export function presentarComidaResumen(c: Comida): RespuestaComidaResumen {
  return {
    id: c.id,
    nombre: c.nombre,
    descripcion: c.descripcion,
    /** No se guarda: lleva adentro la comida entera, así sirve aunque después se borre (ver codigo-compartir.ts). */
    codigoCompartir: codigoDeComida(c),
    cantidadAlimentos: c.alimentos.length,
    calorias: redondear(kcalTotal(c)),
    tieneAlimentosDadosDeBaja: tieneAlimentosDadosDeBaja(c),
    tieneAlimentosModificados: tieneAlimentosModificados(c),
  };
}

/**
 * Detalle de la comida: el total de calorías y nutrientes, y cuánto aporta cada alimento.
 * Necesita alimentos.alimento.{tipoAlimento,nutrientes.nutriente} cargado.
 */
export function presentarComida(c: Comida): RespuestaComida {
  const alimentos = c.alimentos.getItems().map((ac) => {
    const a = ac.alimento;
    const t = a.tipoAlimento;
    return {
      alimentoId: a.id,
      tipoAlimentoId: t.id,
      nombre: t.nombre,
      variedad: a.variedad,
      unidadMedida: t.unidadMedida,
      cantidadAlimento: ac.cantidadAlimento,
      calorias: redondear(kcalDeAlimento(a, ac.cantidadAlimento)),
      nutrientes: a.nutrientes.getItems().map((na) => ({
        id: na.nutriente.id,
        nombre: na.nutriente.nombre,
        unidadMedida: na.nutriente.unidadMedida,
        cantidad: redondear(nutrienteDeAlimento(na.cantidadPor100g, a, ac.cantidadAlimento), 2),
      })),
      activo: a.activo && t.activo,
      alimentoModificado: ac.alimentoModificado,
      esVegano: t.esVegano,
      esVegetariano: t.esVegetariano,
    };
  });

  return {
    ...presentarComidaResumen(c),
    ...clasificar(c),
    alimentos,
    nutrientes: listarNutrientes(sumarNutrientes(c)),
  };
}

/** Lo que hay que cargar para presentar una comida con detalle. */
export const POPULATE_COMIDA = ['alimentos.alimento.tipoAlimento', 'alimentos.alimento.nutrientes.nutriente'] as const;
