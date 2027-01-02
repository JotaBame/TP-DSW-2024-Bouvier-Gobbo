// Test de componente: el inicio con sesión muestra la dieta que sigue, la próxima comida
// según la hora y deja marcarla. La API y la sesión están simuladas (vi.mock): no hace falta el backend.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { InicioPage } from './InicioPage';
import type { Dieta, ResumenDelDia } from '../../models';

const { delDia, marcar, seguida } = vi.hoisted(() => ({ delDia: vi.fn(), marcar: vi.fn(), seguida: vi.fn() }));
vi.mock('../../api/servicios', () => ({ seguimientoServicio: { delDia, marcar }, dietasServicio: { seguida } }));
vi.mock('../../auth/SesionContext', () => ({ useSesion: () => ({ usuario: { nombres: 'Juan' } }) }));

/** Sábado 26 de diciembre de 2026, a las 10:30 (hora local). */
const AHORA = new Date(2026, 11, 26, 10, 30);

function dia(consumida: boolean): ResumenDelDia {
  return {
    fecha: '2026-12-26',
    diaSemana: 'sabado',
    dieta: { id: 1, objetivoDieta: 'Volumen' },
    comidas: [
      { seguimientoId: 7, comidaDietaId: 70, comidaId: 1, nombre: 'Desayuno de avena', horario: '08:00', estado: 'pendiente', calorias: 400, tieneAlimentosDadosDeBaja: false },
      { seguimientoId: 8, comidaDietaId: 80, comidaId: 2, nombre: 'Pollo con arroz', horario: '13:00', estado: consumida ? 'cumplido' : 'pendiente', calorias: 800, tieneAlimentosDadosDeBaja: false },
    ],
    caloriasConsumidas: consumida ? 800 : 0,
    caloriasDelDia: 1200,
    nutrientesConsumidos: [],
    comidasConsumidas: consumida ? 1 : 0,
    comidasDelDia: 2,
    porcentajeDeComidas: consumida ? 50 : 0,
    porcentajeDeCalorias: consumida ? 67 : 0,
    kcalDiarias: 2000,
    porcentajeDeKcalDiarias: consumida ? 40 : 0,
    macrosDiarios: { proteinas: 112, carbohidratos: 480, grasas: 110 },
  };
}

function dieta(fechaCreacion: string, duracionEnDias: number | null): Dieta {
  return {
    id: 1,
    fechaCreacion,
    pesoObjetivo: 75,
    objetivoDieta: 'Volumen',
    duracionEnDias,
    codigoCompartir: 'ABCD1234',
    seguida: true,
    cantidadComidas: 14,
    kcalDiarias: 2000,
    semana: [],
    avisos: [],
  };
}

const mostrar = () =>
  render(
    <MemoryRouter>
      <InicioPage />
    </MemoryRouter>,
  );

describe('InicioPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true, now: AHORA });
    delDia.mockReset();
    marcar.mockReset();
    seguida.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it('muestra la dieta, cuánto lleva con ella y la próxima comida según la hora', async () => {
    delDia.mockResolvedValue(dia(false));
    seguida.mockResolvedValue(dieta('2026-12-14', 30));
    mostrar();
    expect(await screen.findByText('Volumen')).toBeInTheDocument();
    // Del 14 al 26 son 12 días: 1 semana y 5 días, y hoy es el día 13 de 30.
    expect(screen.getByText(/Llevás 1 semana y 5 días con esta dieta · día 13 de 30/)).toBeInTheDocument();
    // Son las 10:30: el desayuno de las 8 ya pasó, la próxima es la de las 13.
    const proxima = screen.getByRole('region', { name: 'Próxima comida' });
    expect(proxima).toHaveTextContent('13:00');
    expect(proxima).toHaveTextContent('Pollo con arroz');
  });

  it('marca la próxima comida y, si no quedan más, no muestra ninguna hasta mañana', async () => {
    delDia.mockResolvedValueOnce(dia(false)).mockResolvedValueOnce(dia(true));
    seguida.mockResolvedValue(dieta('2026-12-26', null));
    marcar.mockResolvedValue({});
    mostrar();
    await userEvent.click(await screen.findByRole('button', { name: 'Ya la comí' }));
    expect(marcar).toHaveBeenCalledWith(8, true);
    expect(await screen.findByText('Cumpliste con todas tus comidas.')).toBeInTheDocument();
    expect(screen.getByText('1 de 2')).toBeInTheDocument();
    expect(screen.getByText(/Empezaste hoy con esta dieta/)).toBeInTheDocument();
  });

  it('avisa cuando terminó la duración de la dieta', async () => {
    delDia.mockResolvedValue(dia(false));
    seguida.mockResolvedValue(dieta('2026-11-01', 30));
    mostrar();
    expect(await screen.findByText(/Tu dieta de 30 días terminó el 30 de noviembre de 2026/)).toBeInTheDocument();
  });

  it('sin dieta, invita a armar una', async () => {
    delDia.mockResolvedValue({ ...dia(false), comidas: [], dieta: null, kcalDiarias: null });
    seguida.mockResolvedValue(null);
    mostrar();
    expect(await screen.findByText('Todavía no seguís ninguna dieta')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Armar una dieta/ })).toHaveAttribute('href', '/dietas/nueva');
  });
});
