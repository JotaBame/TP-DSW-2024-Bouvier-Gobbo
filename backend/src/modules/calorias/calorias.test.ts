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
  macrosDiarios,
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
  it('avisa si el día se aleja más de 2,5%', () => {
    expect(compararConKcalDiarias(2050, 2000)).toEqual({ diferencia: 50, porcentajeDiferencia: 3, fueraDeMargen: false });
    expect(compararConKcalDiarias(2051, 2000).fueraDeMargen).toBe(true);
    expect(compararConKcalDiarias(1950, 2000).fueraDeMargen).toBe(false);
    expect(compararConKcalDiarias(1949, 2000).fueraDeMargen).toBe(true);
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

describe('macrosDiarios', () => {
  it('proteínas 1,6 g por kg, grasas el 30% de las kcal y carbohidratos lo que sobra', () => {
    // 2000 kcal y 60 kg: 96 g de proteína (384 kcal), 67 g de grasa (603 kcal) y (2000 − 384 − 603) / 4 = 253 g de carbohidratos.
    expect(macrosDiarios(2000, 60)).toEqual({ proteinas: 96, grasas: 67, carbohidratos: 253 });
  });

  it('si las proteínas y las grasas ya pasan las kcal, los carbohidratos quedan en 0', () => {
    expect(macrosDiarios(1000, 200)).toEqual({ proteinas: 320, grasas: 33, carbohidratos: 0 });
  });
});
