// Test de componente: el calendario muestra los 7 días de la dieta que sigue el usuario
// y, si no sigue ninguna, invita a armar una.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { CalendarioPage } from './CalendarioPage';
import type { Dieta } from '../../models';

const { seleccionada } = vi.hoisted(() => ({ seleccionada: vi.fn() }));
vi.mock('../../api/servicios', () => ({ dietasServicio: { seleccionada } }));

const dieta: Dieta = {
  id: 4,
  fechaCreacion: '2026-12-20',
  pesoObjetivo: 76,
  objetivoDieta: 'Volumen',
  seleccionada: true,
  cantidadComidas: 2,
  semana: [
    {
      diaSemana: 'lunes',
      calorias: 961,
      comidas: [
        { id: 2, comidaId: 2, nombre: 'Pollo con arroz', horario: '13:00', calorias: 590, consumida: false, tieneAlimentosDadosDeBaja: false },
        { id: 1, comidaId: 1, nombre: 'Desayuno de avena', horario: '08:00', calorias: 371, consumida: true, tieneAlimentosDadosDeBaja: false },
      ],
    },
  ],
};

const mostrar = () =>
  render(
    <MemoryRouter>
      <CalendarioPage />
    </MemoryRouter>,
  );

describe('CalendarioPage', () => {
  beforeEach(() => {
    seleccionada.mockReset();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 21, 10, 0)); // un lunes
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('muestra los 7 días, las comidas ordenadas por horario y marca hoy', async () => {
    seleccionada.mockResolvedValue(dieta);
    mostrar();
    expect(await screen.findByText('Desayuno de avena')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']);
    const nombres = screen.getAllByText(/Desayuno de avena|Pollo con arroz/).map((p) => p.textContent);
    expect(nombres).toEqual(['Desayuno de avena', 'Pollo con arroz']);
    expect(screen.getByText('Hoy')).toBeInTheDocument();
    expect(screen.getAllByText('Sin comidas')).toHaveLength(6);
    expect(screen.getByRole('link', { name: /Cambiar la semana/ })).toHaveAttribute('href', '/dietas/4');
  });

  it('invita a armar una dieta si no sigue ninguna', async () => {
    seleccionada.mockResolvedValue(null);
    mostrar();
    expect(await screen.findByText('Todavía no seguís ninguna dieta')).toBeInTheDocument();
  });
});
