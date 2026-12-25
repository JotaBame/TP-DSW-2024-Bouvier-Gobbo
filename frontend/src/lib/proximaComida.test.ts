// Test de los textos de la próxima comida del inicio.
import { describe, expect, it } from 'vitest';
import { cuandoEs, textoFaltante, yaPaso } from './proximaComida';
import type { ProximaComida } from '../models';

// 2026-12-21 es lunes.
const a_las = (horas: number, minutos = 0) => new Date(2026, 11, 21, horas, minutos);

const proxima = (cambios: Partial<ProximaComida>): ProximaComida => ({
  comidaDietaId: 1,
  comidaId: 1,
  nombre: 'Almuerzo',
  horario: '13:00',
  calorias: 500,
  consumida: false,
  tieneAlimentosDadosDeBaja: false,
  diaSemana: 'lunes',
  fecha: '2026-12-21',
  esHoy: true,
  ...cambios,
});

describe('textoFaltante', () => {
  it('dice cuánto falta en horas y minutos', () => {
    expect(textoFaltante('13:00', a_las(12, 15))).toBe('en 45 min');
    expect(textoFaltante('13:00', a_las(11))).toBe('en 2 h');
    expect(textoFaltante('13:10', a_las(11))).toBe('en 2 h 10 min');
    expect(textoFaltante('13:00', a_las(13))).toBe('ahora');
  });
});

describe('yaPaso', () => {
  it('es true recién cuando pasó el minuto del horario', () => {
    expect(yaPaso('13:00', a_las(13))).toBe(false);
    expect(yaPaso('13:00', a_las(13, 1))).toBe(true);
  });
});

describe('cuandoEs', () => {
  it('si es hoy, dice cuánto falta', () => {
    expect(cuandoEs(proxima({}), a_las(12))).toBe('en 1 h');
  });

  it('si es mañana, lo dice', () => {
    expect(cuandoEs(proxima({ esHoy: false, fecha: '2026-12-22', diaSemana: 'martes' }), a_las(22))).toBe('mañana');
  });

  it('si es más adelante, nombra el día', () => {
    expect(cuandoEs(proxima({ esHoy: false, fecha: '2026-12-23', diaSemana: 'miercoles' }), a_las(22))).toBe('el miércoles');
  });
});
