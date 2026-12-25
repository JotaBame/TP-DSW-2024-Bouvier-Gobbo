// Test unitario: "hoy" depende de la zona horaria.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { diasEntre, esZonaHorariaValida, horaActual, hoyIso, sumarDias } from './fechas.js';

describe('hoyIso', () => {
  afterEach(() => vi.useRealTimers());

  it('devuelve el día de hoy en la zona pedida', () => {
    // 24/12 a las 02:00 UTC: en Argentina (UTC-3) todavía es 23/12.
    vi.useFakeTimers({ now: new Date('2026-12-24T02:00:00Z') });
    expect(hoyIso('America/Argentina/Buenos_Aires')).toBe('2026-12-23');
    expect(hoyIso('UTC')).toBe('2026-12-24');
  });
});

describe('esZonaHorariaValida', () => {
  it('acepta zonas que existen y rechaza las que no', () => {
    expect(esZonaHorariaValida('Europe/Madrid')).toBe(true);
    expect(esZonaHorariaValida('Marte/Olympus')).toBe(false);
  });
});

describe('horaActual', () => {
  afterEach(() => vi.useRealTimers());

  it('devuelve la hora HH:MM en la zona pedida', () => {
    vi.useFakeTimers({ now: new Date('2026-12-24T02:05:00Z') });
    expect(horaActual('America/Argentina/Buenos_Aires')).toBe('23:05');
    expect(horaActual('UTC')).toBe('02:05');
  });
});

describe('diasEntre y sumarDias', () => {
  it('cuentan días sin que importe el cambio de mes o de año', () => {
    expect(diasEntre('2026-12-30', '2027-01-02')).toBe(3);
    expect(diasEntre('2027-01-02', '2026-12-30')).toBe(-3);
    expect(sumarDias('2026-12-30', 3)).toBe('2027-01-02');
  });
});
