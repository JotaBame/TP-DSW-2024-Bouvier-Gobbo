// Test unitario: "hoy" depende de la zona horaria.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { esZonaHorariaValida, hoyIso } from './fechas.js';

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

describe('fechaHoraLocal', () => {
  it('guarda la hora de reloj tal cual y se puede leer el día y el horario', async () => {
    const { fechaHoraLocal, fechaDe, horarioDe, sumarDias } = await import('./fechas.js');
    const fh = fechaHoraLocal('2026-12-31', '23:30');
    expect(fechaDe(fh)).toBe('2026-12-31');
    expect(horarioDe(fh)).toBe('23:30');
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
  });
});
