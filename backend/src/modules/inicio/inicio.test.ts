// Test unitario: próxima comida y avance de la dieta, sin base de datos.
import { describe, expect, it } from 'vitest';
import type { Dieta } from '../dieta/dieta.entity.js';
import { avanceDeLaDieta, proximaComida } from './inicio.service.js';

/** Una ComidaDieta de mentira, con lo justo que usan los cálculos. */
function comidaDieta(id: number, diaSemana: string, horario: string, consumida = false) {
  const comida = { id, nombre: `Comida ${id}`, alimentos: { getItems: () => [] } };
  return { id, diaSemana, horario, consumida, comida };
}

function dieta(comidas: ReturnType<typeof comidaDieta>[], fechaCreacion = '2026-12-01') {
  return { id: 1, fechaCreacion, objetivoDieta: 'Prueba', comidas: { getItems: () => comidas } } as unknown as Dieta;
}

// 2026-12-21 es lunes.
const LUNES = '2026-12-21';

describe('proximaComida', () => {
  const d = dieta([comidaDieta(1, 'lunes', '08:00'), comidaDieta(2, 'lunes', '13:00'), comidaDieta(3, 'miercoles', '09:00')]);

  it('es la primera de hoy cuyo horario todavía no pasó', () => {
    expect(proximaComida(d, LUNES, '10:30')).toMatchObject({ comidaDietaId: 2, fecha: LUNES, esHoy: true });
  });

  it('saltea las de hoy que ya se consumieron', () => {
    const conDesayuno = dieta([comidaDieta(1, 'lunes', '08:00', true), comidaDieta(2, 'lunes', '13:00')]);
    expect(proximaComida(conDesayuno, LUNES, '07:00')).toMatchObject({ comidaDietaId: 2 });
  });

  it('si hoy no queda ninguna, busca en los días siguientes', () => {
    expect(proximaComida(d, LUNES, '20:00')).toMatchObject({ comidaDietaId: 3, fecha: '2026-12-23', esHoy: false });
  });

  it('sin dieta o sin comidas no hay próxima comida', () => {
    expect(proximaComida(null, LUNES, '10:00')).toBeNull();
    expect(proximaComida(dieta([]), LUNES, '10:00')).toBeNull();
  });
});

describe('avanceDeLaDieta', () => {
  it('cuenta días y semanas completas desde la creación, y las comidas marcadas', () => {
    const d = dieta([comidaDieta(1, 'lunes', '08:00', true), comidaDieta(2, 'martes', '08:00')], '2026-12-01');
    expect(avanceDeLaDieta(d, LUNES)).toEqual({
      diasConLaDieta: 20,
      semanasConLaDieta: 2,
      comidasMarcadasEnLaSemana: 1,
      comidasDeLaSemana: 2,
    });
  });
});
