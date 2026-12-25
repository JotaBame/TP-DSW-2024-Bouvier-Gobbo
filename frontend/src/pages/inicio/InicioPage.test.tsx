// Test de componente: el inicio (que reemplaza a "Hoy") muestra el seguimiento del día,
// la próxima comida y deja marcar una comida.
// La API está simulada (vi.mock), así que no hace falta el backend.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { InicioPage } from './InicioPage';
import type { ResumenDelDia } from '../../models';

const { delDia, marcar } = vi.hoisted(() => ({ delDia: vi.fn(), marcar: vi.fn() }));
vi.mock('../../api/servicios', () => ({ seguimientoServicio: { delDia, marcar } }));
vi.mock('../../auth/SesionContext', () => ({ useSesion: () => ({ usuario: { nombres: 'Juan' } }) }));

function resumen(consumida: boolean): ResumenDelDia {
  return {
    fecha: '2026-12-21',
    diaSemana: 'lunes',
    dieta: { id: 1, objetivoDieta: 'Comer ordenado' },
    comidas: [
      { comidaDietaId: 7, comidaId: 1, nombre: 'Desayuno de avena', horario: '08:00', calorias: 371, consumida, tieneAlimentosDadosDeBaja: false },
      { comidaDietaId: 8, comidaId: 2, nombre: 'Pollo con arroz', horario: '13:00', calorias: 590, consumida: false, tieneAlimentosDadosDeBaja: true },
    ],
    caloriasConsumidas: consumida ? 371 : 0,
    caloriasDiarias: 961,
    comidasConsumidas: consumida ? 1 : 0,
    comidasDelDia: 2,
    porcentajeDeComidas: consumida ? 50 : 0,
    porcentajeDeCalorias: consumida ? 39 : 0,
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
    delDia.mockReset();
    marcar.mockReset();
    // Las 10:00 del día de prueba: el desayuno de las 08:00 ya pasó, el almuerzo de las 13:00 no.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 21, 10, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('muestra las comidas del día y avisa si una tiene un alimento dado de baja', async () => {
    delDia.mockResolvedValue(resumen(false));
    mostrar();
    expect(await screen.findByText('Desayuno de avena')).toBeInTheDocument();
    // Aparece dos veces: como próxima comida y en la lista del día.
    expect(screen.getAllByText('Pollo con arroz')).toHaveLength(2);
    expect(screen.getByText('0 de 2')).toBeInTheDocument();
    expect(screen.getByText(/Reemplazá un alimento/)).toBeInTheDocument();
  });

  it('muestra la próxima comida sin marcar cuyo horario no pasó, y cuánto falta', async () => {
    delDia.mockResolvedValue(resumen(false));
    mostrar();
    expect(await screen.findByText('Próxima comida')).toBeInTheDocument();
    expect(screen.getByText('en 3 h')).toBeInTheDocument();
    expect(screen.getAllByText('Pollo con arroz')).toHaveLength(2);
  });

  it('avisa cuando ya no quedan comidas por hoy', async () => {
    vi.setSystemTime(new Date(2026, 11, 21, 22, 0));
    delDia.mockResolvedValue(resumen(false));
    mostrar();
    expect(await screen.findByText('No te quedan comidas por hoy')).toBeInTheDocument();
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

  it('invita a armar una dieta cuando no sigue ninguna, y muestra los accesos rápidos', async () => {
    delDia.mockResolvedValue({ ...resumen(false), dieta: null, comidas: [] });
    mostrar();
    expect(await screen.findByText('Todavía no seguís ninguna dieta')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Armar una dieta/ })).toHaveAttribute('href', '/dietas/nueva');
    const accesos = screen.getByRole('navigation', { name: 'Accesos rápidos' });
    expect(within(accesos).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/alimentos', '/dietas', '/dietas/nueva', '/calendario']);
  });
});
