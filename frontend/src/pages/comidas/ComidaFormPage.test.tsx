// Test de componente: armar una comida nueva de punta a punta (nombre, buscar y agregar
// un alimento, guardar). La API está simulada.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ComidaFormPage } from './ComidaFormPage';
import type { AlimentoResumen } from '../../models';

const { listar, crear } = vi.hoisted(() => ({ listar: vi.fn(), crear: vi.fn() }));
vi.mock('../../api/servicios', () => ({
  alimentosServicio: { listar, obtener: vi.fn() },
  comidasServicio: { crear, obtener: vi.fn(), modificar: vi.fn(), eliminar: vi.fn() },
}));

const avena: AlimentoResumen = {
  id: 1,
  nombre: 'Avena arrollada',
  marca: 'Quaker',
  unidadMedida: 'g',
  cantidadBase: 100,
  kcalCada100g: 389,
  esVegetariano: true,
  esVegano: true,
  activo: true,
};

function mostrar() {
  render(
    <MemoryRouter initialEntries={['/comidas/nueva']}>
      <Routes>
        <Route path="/comidas/nueva" element={<ComidaFormPage />} />
        <Route path="/comidas" element={<p>Listado de comidas</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ComidaFormPage', () => {
  beforeEach(() => {
    listar.mockReset().mockResolvedValue([avena]);
    crear.mockReset().mockResolvedValue({ id: 9 });
  });

  it('arma una comida con un alimento y la guarda', async () => {
    mostrar();
    await userEvent.type(await screen.findByLabelText(/Nombre/), 'Desayuno');
    await userEvent.click(await screen.findByRole('button', { name: /Avena arrollada/ }));
    // Total de la comida y calorías de la fila.
    expect(screen.getAllByText('389 kcal')).toHaveLength(2);
    await userEvent.click(screen.getByRole('button', { name: 'Crear comida' }));
    expect(crear).toHaveBeenCalledWith({ nombre: 'Desayuno', descripcion: '', alimentos: [{ alimentoId: 1, cantidadUnidad: 100 }] });
    expect(await screen.findByText('Listado de comidas')).toBeInTheDocument();
  });

  it('apretar Enter en el buscador no envía la comida', async () => {
    mostrar();
    await userEvent.type(await screen.findByLabelText(/Nombre/), 'Desayuno');
    await userEvent.type(screen.getByLabelText('Buscar alimento'), 'avena{Enter}');
    expect(crear).not.toHaveBeenCalled();
    expect(screen.queryByText('Agregá al menos un alimento.')).not.toBeInTheDocument();
  });
});
