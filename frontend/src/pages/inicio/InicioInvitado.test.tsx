// Test de componente: sin sesión, el inicio invita a crear una cuenta o a entrar,
// y marca qué accesos necesitan una cuenta.
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { InicioInvitado } from './InicioInvitado';

describe('InicioInvitado', () => {
  it('invita a crear una cuenta o a iniciar sesión', () => {
    render(
      <MemoryRouter>
        <InicioInvitado />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: /Crear cuenta/ })).toHaveAttribute('href', '/registro');
    expect(screen.getByRole('link', { name: /Iniciar sesión/ })).toHaveAttribute('href', '/login');
    const accesos = screen.getByRole('navigation', { name: 'Accesos rápidos' });
    expect(within(accesos).getAllByText('Necesitás una cuenta.')).toHaveLength(3);
    expect(within(accesos).getByText('Calorías y nutrientes de cada alimento.')).toBeInTheDocument();
  });
});
