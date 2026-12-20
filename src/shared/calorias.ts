import { AJUSTE_CALORIAS_POR_TIPO, CANTIDAD_BASE_NUTRICIONAL, DECIMALES_CALORIAS, KCAL_POR_KG_MANTENIMIENTO } from "./constantes.js";

//calcula las calorías de una cantidad de alimento a partir de sus calorías cada CANTIDAD_BASE_NUTRICIONAL unidades
//ej: 52 kcal cada 100 g y 250 g de alimento => 130 kcal
export function calcularCalorias(caloriasPorBase: number, cantidad: number): number {
    return redondearCalorias((caloriasPorBase * cantidad) / CANTIDAD_BASE_NUTRICIONAL);
}

export function redondearCalorias(calorias: number): number {
    const factor = 10 ** DECIMALES_CALORIAS;
    return Math.round(calorias * factor) / factor;
}

//meta diaria de calorías estimada a partir del peso y del tipo de objetivo (ver constantes.ts)
export function estimarCaloriasDiarias(peso: number, tipo: string): number {
    return Math.round(peso * KCAL_POR_KG_MANTENIMIENTO + (AJUSTE_CALORIAS_POR_TIPO[tipo] ?? 0));
}
