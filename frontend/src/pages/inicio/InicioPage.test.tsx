// Test de componente: el inicio (que reemplaza a "Hoy") muestra el día, la próxima comida,
// cuánto lleva con la dieta, deja marcar una comida e invita a armar una dieta si no tiene.
// La API está simulada (vi.mock), así que no hace falta el backend.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { InicioPage } from './InicioPage';
import type { ProximaComida, ResumenInicio } from '../../models';

const { resumen, marcar } = vi.hoisted(() => ({ resumen: vi.fn(), marcar: vi.fn() }));
vi.mock('../../api/servicios', () => ({ inicioServicio: { resumen }, seguimientoServicio: { marcar } }));
vi.mock('../../auth/SesionContext', () => ({ useSesion: () => ({ usuario: { nombres: 'Juan' } }) }));

const desayuno = { comidaDietaId: 7, comidaId: 1, nombre: 'Desayuno de avena', horario: '08:00', calorias: 371, tieneAlimentosDadosDeBaja: false };
const almuerzo = { comidaDietaId: 8, comidaId: 2, nombre: 'Pollo con arroz', horario: '13:00', calorias: 590, consumida: false, tieneAlimentosDadosDeBaja: true };

function datos(consumida: boolean, proxima: ProximaComida | null = { ...almuerzo, diaSemana: 'lunes', fecha: '2026-12-21', esHoy: true }): ResumenInicio {
  return {
    tieneDieta: true,
    dieta: {
      id: 1,
      objetivoDieta: 'Comer ordenado',
      fechaCreacion: '2026-12-11',
      diasConLaDieta: 10,
      semanasConLaDieta: 1,
      comidasMarcadasEnLaSemana: consumida ? 4 : 3,
      comidasDeLaSemana: 14,
    },
    hoy: {
      fecha: '2026-12-21',
      diaSemana: 'lunes',
      dieta: { id: 1, objetivoDieta: 'Comer ordenado' },
      comidas: [{ ...desayuno, consumida }, almuerzo],
      caloriasConsumidas: consumida ? 371 : 0,
      caloriasDiarias: 961,
      comidasConsumidas: consumida ? 1 : 0,
      comidasDelDia: 2,
      porcentajeDeComidas: consumida ? 50 : 0,
      porcentajeDeCalorias: consumida ? 39 : 0,
    },
    proximaComida: proxima,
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
    resumen.mockReset();
    marcar.mockReset();
    // Las 10:00 del lunes de prueba: el desayuno de las 08:00 ya pasó, el almuerzo de las 13:00 no.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 21, 10, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('muestra las comidas del día y avisa si una tiene un alimento dado de baja', async () => {
    resumen.mockResolvedValue(datos(false));
    mostrar();
    expect(await screen.findByText('Desayuno de avena')).toBeInTheDocument();
    // Aparece dos veces: como próxima comida y en la lista del día.
    expect(screen.getAllByText('Pollo con arroz')).toHaveLength(2);
    expect(screen.getByText('0 de 2')).toBeInTheDocument();
    expect(screen.getByText(/Reemplazá un alimento/)).toBeInTheDocument();
  });

  it('muestra la próxima comida y cuánto falta', async () => {
    resumen.mockResolvedValue(datos(false));
    mostrar();
    expect(await screen.findByText('Próxima comida')).toBeInTheDocument();
    expect(screen.getByText('en 3 h')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Marcar como consumida' })).toBeInTheDocument();
  });

  it('si hoy no quedan comidas muestra la de mañana, sin dejar marcarla', async () => {
    resumen.mockResolvedValue(datos(false, { ...almuerzo, diaSemana: 'martes', fecha: '2026-12-22', esHoy: false }));
    mostrar();
    expect(await screen.findByText('Hoy no quedan más. La próxima es')).toBeInTheDocument();
    expect(screen.getByText('mañana')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Marcar como consumida' })).not.toBeInTheDocument();
  });

  it('muestra cuánto lleva con la dieta y las comidas marcadas de la semana', async () => {
    resumen.mockResolvedValue(datos(false));
    mostrar();
    expect(await screen.findByText('Llevás 1 semana y 3 días con esta dieta')).toBeInTheDocument();
    expect(screen.getByText('3 de 14')).toBeInTheDocument();
  });

  it('marca una comida como consumida y actualiza las calorías del día', async () => {
    resumen.mockResolvedValueOnce(datos(false)).mockResolvedValueOnce(datos(true));
    marcar.mockResolvedValue({ comidaDietaId: 7, consumida: true });
    mostrar();
    const lista = await screen.findByRole('region', { name: 'Comidas de hoy' });
    const [botonDesayuno] = within(lista).getAllByRole('button', { name: 'Marcar' });
    await userEvent.click(botonDesayuno);
    expect(marcar).toHaveBeenCalledWith(7, true);
    expect(await screen.findByText('1 de 2')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
  });

  it('invita a armar una dieta cuando no sigue ninguna, y muestra los accesos rápidos', async () => {
    resumen.mockResolvedValue({ ...datos(false, null), tieneDieta: false, dieta: null });
    mostrar();
    expect(await screen.findByText('Todavía no seguís ninguna dieta')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Armar una dieta/ })).toHaveAttribute('href', '/dietas/nueva');
    const accesos = screen.getByRole('navigation', { name: 'Accesos rápidos' });
    expect(within(accesos).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/alimentos', '/dietas', '/dietas/nueva', '/calendario']);
  });
});
