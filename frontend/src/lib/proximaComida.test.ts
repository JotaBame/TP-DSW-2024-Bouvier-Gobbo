// Test de la regla de la próxima comida del inicio.
import { describe, expect, it } from 'vitest';
import { proximaComida, textoFaltante } from './proximaComida';
import type { ComidaDelDia } from '../models';

const comida = (id: number, horario: string, consumida = false): ComidaDelDia => ({
  comidaDietaId: id,
  comidaId: id,
  nombre: `Comida ${id}`,
  horario,
  calorias: 100,
  consumida,
  tieneAlimentosDadosDeBaja: false,
});

const a_las = (horas: number, minutos = 0) => new Date(2026, 11, 21, horas, minutos);

describe('proximaComida', () => {
  it('elige la primera sin marcar cuyo horario no pasó, aunque vengan desordenadas', () => {
    const comidas = [comida(3, '20:00'), comida(1, '08:00'), comida(2, '13:00')];
    expect(proximaComida(comidas, a_las(9))?.comidaDietaId).toBe(2);
  });

  it('saltea las que ya están marcadas', () => {
    const comidas = [comida(1, '13:00', true), comida(2, '20:00')];
    expect(proximaComida(comidas, a_las(9))?.comidaDietaId).toBe(2);
  });

  it('cuenta la comida de este mismo minuto como próxima', () => {
    expect(proximaComida([comida(1, '13:00')], a_las(13))?.comidaDietaId).toBe(1);
  });

  it('devuelve null si ya no queda ninguna por hoy (no adelanta la de mañana)', () => {
    expect(proximaComida([comida(1, '08:00'), comida(2, '13:00')], a_las(22))).toBeNull();
    expect(proximaComida([], a_las(9))).toBeNull();
  });
});

describe('textoFaltante', () => {
  it('dice cuánto falta en horas y minutos', () => {
    expect(textoFaltante('13:00', a_las(12, 15))).toBe('en 45 min');
    expect(textoFaltante('13:00', a_las(11))).toBe('en 2 h');
    expect(textoFaltante('13:10', a_las(11))).toBe('en 2 h 10 min');
    expect(textoFaltante('13:00', a_las(13))).toBe('ahora');
  });
});
