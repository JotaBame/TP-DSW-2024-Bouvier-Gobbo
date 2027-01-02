// Las cuentas del front tienen que dar lo mismo que las del backend (backend/src/modules/calorias).
import { describe, expect, it } from 'vitest';
import { fueraDeMargen, gramosDe, kcalDe, kcalDiarias } from './calorias';

describe('calorías', () => {
  it('los alimentos por unidad se pasan a gramos con lo que pesa una unidad', () => {
    const huevo = { unidadMedida: 'unidad' as const, porcionReferencia: 50, kcalPor100g: 155 };
    expect(gramosDe(huevo, 3)).toBe(150);
    expect(kcalDe(huevo, 3)).toBeCloseTo(232.5);
  });

  it('en gramos y ml la cantidad ya es la que se usa', () => {
    expect(kcalDe({ unidadMedida: 'ml', porcionReferencia: 100, kcalPor100g: 35 }, 300)).toBeCloseTo(105);
  });

  it('calorías diarias con Mifflin-St Jeor, actividad y ±500 según el objetivo', () => {
    const datos = { sexo: 'masculino' as const, nivelActividad: 'alto' as const, altura: 178, fechaNacimiento: '1999-08-20' };
    // 27 años: 10·70 + 6,25·178 − 5·27 + 5 = 1682,5; × 1,725 = 2902,3; +500 por subir de peso = 3402.
    expect(kcalDiarias(datos, 70, 76, '2026-12-26')).toBe(3402);
    expect(kcalDiarias(datos, 70, 70, '2026-12-26')).toBe(2902);
    expect(kcalDiarias(datos, 70, 65, '2026-12-26')).toBe(2402);
  });

  it('avisa solo si el día se aleja más de un 2,5 %', () => {
    expect(fueraDeMargen(2050, 2000)).toBe(false);
    expect(fueraDeMargen(1950, 2000)).toBe(false);
    expect(fueraDeMargen(2051, 2000)).toBe(true);
    expect(fueraDeMargen(1949, 2000)).toBe(true);
  });
});
