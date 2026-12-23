// Test unitario: los cálculos de calorías no necesitan base ni servidor.
import { describe, expect, it } from 'vitest';
import { kcalDeAlimento, kcalDeComida, porcentaje } from './calorias.js';
import { UnidadAlimento } from '../alimento/alimento.entity.js';

const avena = { unidadMedida: UnidadAlimento.GRAMO, kcalCada100g: 389 }; // cada 100 g
const leche = { unidadMedida: UnidadAlimento.MILILITRO, kcalCada100g: 42 }; // cada 100 ml
const huevo = { unidadMedida: UnidadAlimento.UNIDAD, kcalCada100g: 72 }; // por unidad

describe('kcalDeAlimento', () => {
  it('usa 100 g como base para los alimentos en gramos', () => {
    expect(kcalDeAlimento(avena, 50)).toBeCloseTo(194.5);
  });

  it('usa 100 ml como base para los líquidos', () => {
    expect(kcalDeAlimento(leche, 250)).toBeCloseTo(105);
  });

  it('usa 1 unidad como base para los alimentos que se cuentan', () => {
    expect(kcalDeAlimento(huevo, 2)).toBe(144);
  });
});

describe('kcalDeComida', () => {
  it('suma las calorías de cada alimento', () => {
    const desayuno = [
      { alimento: avena, cantidadUnidad: 50 },
      { alimento: leche, cantidadUnidad: 250 },
      { alimento: huevo, cantidadUnidad: 2 },
    ];
    expect(kcalDeComida(desayuno)).toBeCloseTo(443.5);
  });

  it('da 0 para una comida sin alimentos', () => {
    expect(kcalDeComida([])).toBe(0);
  });
});

describe('porcentaje', () => {
  it('redondea al entero', () => {
    expect(porcentaje(1, 3)).toBe(33);
  });

  it('no divide por cero', () => {
    expect(porcentaje(5, 0)).toBe(0);
  });
});
