// Test unitario: los cálculos de calorías no necesitan base ni servidor.
import { describe, expect, it } from 'vitest';
import {
  compararConKcalDiarias,
  edadEn,
  gastoEnReposo,
  kcalDeAlimento,
  kcalDeComida,
  kcalDiarias,
  kcalPorPorcion,
  nutrienteCada100gDeComida,
  nutrienteDeAlimento,
  porcentaje,
} from './calorias.js';
import { UnidadAlimento } from '../tipo-alimento/tipo-alimento.entity.js';
import { NivelActividad, Sexo } from '../usuario/usuario.entity.js';

const avena = { kcalPor100g: 389, tipoAlimento: { unidadMedida: UnidadAlimento.GRAMO, porcionReferencia: 100 } };
const leche = { kcalPor100g: 42, tipoAlimento: { unidadMedida: UnidadAlimento.MILILITRO, porcionReferencia: 100 } };
// Un huevo pesa unos 50 g y tiene 144 kcal cada 100 g.
const huevo = { kcalPor100g: 144, tipoAlimento: { unidadMedida: UnidadAlimento.UNIDAD, porcionReferencia: 50 } };

describe('kcalDeAlimento', () => {
  it('cuenta cada 100 g para los alimentos en gramos', () => {
    expect(kcalDeAlimento(avena, 50)).toBeCloseTo(194.5);
  });

  it('cuenta cada 100 ml para los líquidos', () => {
    expect(kcalDeAlimento(leche, 250)).toBeCloseTo(105);
  });

  it('pasa las unidades a gramos con lo que pesa una unidad', () => {
    // 2 huevos = 100 g = 144 kcal
    expect(kcalDeAlimento(huevo, 2)).toBe(144);
  });
});

describe('porciones y nutrientes', () => {
  it('kcalPorPorcion usa la porción de referencia', () => {
    expect(kcalPorPorcion(huevo)).toBe(72);
    expect(kcalPorPorcion(avena)).toBe(389);
  });

  it('un nutriente se cuenta igual que las calorías', () => {
    // 12,6 g de proteína cada 100 g de huevo: 3 huevos (150 g) tienen 18,9 g
    expect(nutrienteDeAlimento(12.6, huevo, 3)).toBeCloseTo(18.9);
  });
});

describe('kcalDeComida', () => {
  it('suma las calorías de cada alimento', () => {
    const desayuno = [
      { alimento: avena, cantidadAlimento: 50 },
      { alimento: leche, cantidadAlimento: 250 },
      { alimento: huevo, cantidadAlimento: 2 },
    ];
    expect(kcalDeComida(desayuno)).toBeCloseTo(443.5);
  });

  it('da 0 para una comida sin alimentos', () => {
    expect(kcalDeComida([])).toBe(0);
  });
});

describe('nutrienteCada100gDeComida', () => {
  it('divide lo que suma el nutriente por lo que pesa la comida, contando unidades y ml', () => {
    // 50 g de avena (13 g de proteína cada 100 g), 250 ml de leche (3,2) y 2 huevos de 50 g (12,6).
    // Proteína: 6,5 + 8 + 12,6 = 27,1 g en 400 g de comida → 6,775 g cada 100 g.
    const desayuno = [
      { alimento: avena, cantidadAlimento: 50, cantidadPor100g: 13 },
      { alimento: leche, cantidadAlimento: 250, cantidadPor100g: 3.2 },
      { alimento: huevo, cantidadAlimento: 2, cantidadPor100g: 12.6 },
    ];
    expect(nutrienteCada100gDeComida(desayuno)).toBeCloseTo(6.775);
  });

  it('un alimento sin el nutriente suma peso pero no nutriente', () => {
    const items = [
      { alimento: avena, cantidadAlimento: 100, cantidadPor100g: 4 },
      { alimento: leche, cantidadAlimento: 100, cantidadPor100g: 0 },
    ];
    expect(nutrienteCada100gDeComida(items)).toBeCloseTo(2);
  });

  it('da 0 para una comida sin alimentos', () => {
    expect(nutrienteCada100gDeComida([])).toBe(0);
  });
});

describe('kcalDiarias (Mifflin-St Jeor)', () => {
  const hombre = { sexo: Sexo.MASCULINO, nivelActividad: NivelActividad.MEDIO, altura: 180, fechaNacimiento: '1996-06-15' };
  const hoy = '2026-12-26';

  it('calcula la edad según si ya cumplió años', () => {
    expect(edadEn('1996-06-15', hoy)).toBe(30);
    expect(edadEn('1996-12-27', hoy)).toBe(29);
  });

  it('gasto en reposo: 10·peso + 6,25·altura − 5·edad + 5 (hombres) o − 161 (mujeres)', () => {
    // 800 + 1125 − 150 + 5 = 1780
    expect(gastoEnReposo(hombre, 80, hoy)).toBe(1780);
    expect(gastoEnReposo({ ...hombre, sexo: Sexo.FEMENINO }, 80, hoy)).toBe(1614);
  });

  it('multiplica por la actividad y ajusta 500 kcal según el objetivo de peso', () => {
    // 1780 × 1,55 = 2759
    expect(kcalDiarias(hombre, 80, 80, hoy)).toBe(2759);
    expect(kcalDiarias(hombre, 80, 75, hoy)).toBe(2259);
    expect(kcalDiarias(hombre, 80, 85, hoy)).toBe(3259);
  });
});

describe('compararConKcalDiarias', () => {
  it('avisa si el día se aleja más de 2%', () => {
    expect(compararConKcalDiarias(2040, 2000)).toEqual({ diferencia: 40, porcentajeDiferencia: 2, fueraDeMargen: false });
    expect(compararConKcalDiarias(2041, 2000).fueraDeMargen).toBe(true);
    expect(compararConKcalDiarias(1960, 2000).fueraDeMargen).toBe(false);
    expect(compararConKcalDiarias(1800, 2000)).toEqual({ diferencia: -200, porcentajeDiferencia: -10, fueraDeMargen: true });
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
