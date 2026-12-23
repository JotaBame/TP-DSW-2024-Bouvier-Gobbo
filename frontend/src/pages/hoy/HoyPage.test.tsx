// Test de componente: la pantalla "Hoy" muestra el seguimiento y deja marcar una comida.
// La API está simulada (vi.mock), así que no hace falta el backend.
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { HoyPage } from './HoyPage';
import type { ResumenDelDia } from '../../models';

const { delDia, marcar } = vi.hoisted(() => ({ delDia: vi.fn(), marcar: vi.fn() }));
vi.mock('../../api/servicios', () => ({ seguimientoServicio: { delDia, marcar } }));

function resumen(consumida: boolean): ResumenDelDia {
  return {
    fecha: '2026-12-21',
    diaSemana: 'lunes',
    dieta: { id: 1, objetivoDieta: 'Comer ordenado' },
    comidas: [
      { comidaDietaId: 7, comidaId: 1, nombre: 'Desayuno de avena', horario: '08:00', calorias: 371, consumida, tieneAlimentosDadosDeBaja: false },
      { comidaDietaId: 8, comidaId: 2, nombre: 'Pollo con arroz', horario: '13:00', calorias: 589.5, consumida: false, tieneAlimentosDadosDeBaja: true },
    ],
    caloriasConsumidas: consumida ? 371 : 0,
    caloriasDiarias: 960.5,
    comidasConsumidas: consumida ? 1 : 0,
    comidasDelDia: 2,
    porcentajeDeComidas: consumida ? 50 : 0,
    porcentajeDeCalorias: consumida ? 39 : 0,
  };
}

const mostrar = () =>
  render(
    <MemoryRouter>
      <HoyPage />
    </MemoryRouter>,
  );

describe('HoyPage', () => {
  beforeEach(() => {
    delDia.mockReset();
    marcar.mockReset();
  });

  it('muestra las comidas del día y avisa si una tiene un alimento dado de baja', async () => {
    delDia.mockResolvedValue(resumen(false));
    mostrar();
    expect(await screen.findByText('Desayuno de avena')).toBeInTheDocument();
    expect(screen.getByText('Pollo con arroz')).toBeInTheDocument();
    expect(screen.getByText('0 de 2')).toBeInTheDocument();
    expect(screen.getByText(/Reemplazá un alimento/)).toBeInTheDocument();
  });

  it('marca una comida como consumida y actualiza las calorías del día', async () => {
    delDia.mockResolvedValueOnce(resumen(false)).mockResolvedValueOnce(resumen(true));
    marcar.mockResolvedValue({ comidaDietaId: 7, consumida: true });
    mostrar();
    const [botonDesayuno] = await screen.findAllByRole('button', { name: 'Marcar' });
    await userEvent.click(botonDesayuno);
    expect(marcar).toHaveBeenCalledWith(7, true);
    expect(await screen.findByText('1 de 2')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
  });

  it('invita a elegir una dieta cuando no sigue ninguna', async () => {
    delDia.mockResolvedValue({ ...resumen(false), dieta: null, comidas: [] });
    mostrar();
    expect(await screen.findByText('Todavía no seguís ninguna dieta')).toBeInTheDocument();
  });
});
