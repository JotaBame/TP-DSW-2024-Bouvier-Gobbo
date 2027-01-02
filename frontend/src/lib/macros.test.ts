import { describe, expect, it } from 'vitest';
import { problemaDeContraseña } from './contraseña';
import { porHorarioYCalorias } from './formato';
import { macrosDe, macrosDiarios } from './macros';
import { ordenarNutrientes } from './nutrientes';

describe('macros diarios', () => {
  it('proteínas 1,6 g por kg, grasas 30 % de las kcal y carbohidratos el resto', () => {
    const m = macrosDiarios(3000, 80);
    expect(m.proteinas).toBeCloseTo(128);
    expect(m.grasas).toBeCloseTo(100);
    expect(m.carbohidratos).toBeCloseTo((3000 - 128 * 4 - 100 * 9) / 4);
  });

  it('suma los tres por nombre, sin importar tildes ni mayúsculas', () => {
    expect(macrosDe([{ nombre: 'Proteínas', cantidad: 10 }, { nombre: 'proteinas', cantidad: 5 }, { nombre: 'Fibra', cantidad: 3 }])).toEqual({ proteinas: 15, carbohidratos: 0, grasas: 0 });
  });

  it('ordena proteínas, carbohidratos y grasas antes que el resto', () => {
    const lista = [
      { nombre: 'Calcio', tipo: 'micro' as const },
      { nombre: 'Fibra', tipo: 'macro' as const },
      { nombre: 'Grasas', tipo: 'macro' as const },
      { nombre: 'Carbohidratos', tipo: 'macro' as const },
      { nombre: 'Proteínas', tipo: 'macro' as const },
    ];
    expect(ordenarNutrientes(lista).map((n) => n.nombre)).toEqual(['Proteínas', 'Carbohidratos', 'Grasas', 'Fibra', 'Calcio']);
  });
});

describe('comidas a la misma hora', () => {
  it('van primero las de más calorías', () => {
    const comidas = [
      { horario: '13:00', calorias: 300 },
      { horario: '08:00', calorias: 100 },
      { horario: '13:00', calorias: 900 },
    ];
    expect(porHorarioYCalorias(comidas, (c) => c.calorias).map((c) => `${c.horario} ${c.calorias}`)).toEqual(['08:00 100', '13:00 900', '13:00 300']);
  });
});

describe('contraseña', () => {
  it('dice todo lo que falta de una', () => {
    expect(problemaDeContraseña('abc')).toBe('Le falta 5 caracteres más, una mayúscula y un número.');
    expect(problemaDeContraseña('Abcdefg1')).toBeUndefined();
  });
});
