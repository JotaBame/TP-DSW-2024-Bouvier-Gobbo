// Test unitario: los cálculos de calorías no necesitan base ni servidor.
import { describe, expect, it } from 'vitest';
import { caloriasDiarias, edadEn, kcalDeAlimento, kcalDeComida, porcentaje } from './calorias.js';
import { UnidadAlimento } from '../alimento/alimento.entity.js';
import { NivelActividad, Sexo } from '../usuario/usuario.entity.js';

const avena = { unidadMedida: UnidadAlimento.GRAMO, kcalPorBase: 389 }; // cada 100 g
const leche = { unidadMedida: UnidadAlimento.MILILITRO, kcalPorBase: 42 }; // cada 100 ml
const huevo = { unidadMedida: UnidadAlimento.UNIDAD, kcalPorBase: 72 }; // por unidad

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
      { alimento: avena, cantidad: 50 },
      { alimento: leche, cantidad: 250 },
      { alimento: huevo, cantidad: 2 },
    ];
    expect(kcalDeComida(desayuno)).toBeCloseTo(443.5);
  });

  it('da 0 para una comida sin alimentos', () => {
    expect(kcalDeComida([])).toBe(0);
  });
});

describe('edadEn', () => {
  it('no suma el año si todavía no cumplió', () => {
    expect(edadEn('2000-12-24', '2026-12-23')).toBe(25);
  });

  it('suma el año el día del cumpleaños', () => {
    expect(edadEn('2000-12-23', '2026-12-23')).toBe(26);
  });
});

describe('caloriasDiarias', () => {
  it('aplica Mifflin-St Jeor y el factor de actividad', () => {
    const persona = {
      sexo: Sexo.MASCULINO,
      peso: 70,
      altura: 175,
      fechaNacimiento: '2000-01-01',
      nivelActividad: NivelActividad.MODERADO,
    };
    // reposo = 10*70 + 6.25*175 - 5*26 + 5 = 1668.75 ; × 1.55 = 2586.56
    expect(caloriasDiarias(persona, '2026-12-23')).toBe(2587);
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
