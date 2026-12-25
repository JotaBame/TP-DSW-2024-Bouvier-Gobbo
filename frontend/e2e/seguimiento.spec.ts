// Recorre el caso de uso "Usuario realiza seguimiento" con el usuario demo.
import { expect, test } from '@playwright/test';

/** Usuario de la dieta Volumen que carga el seeder del backend (backend/src/seeders). */
const DEMO = { email: 'volumen@bizzfitness.local', contraseña: 'Volumen123' };

test('el usuario entra, ve el inicio con las comidas de hoy y marca una como consumida', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(DEMO.email);
  await page.getByLabel('Contraseña').fill(DEMO.contraseña);
  await page.getByRole('button', { name: 'Entrar' }).click();

  await expect(page.getByRole('heading', { name: /^Hola,/ })).toBeVisible();
  const primera = page.getByRole('region', { name: 'Comidas de hoy' }).getByRole('button', { name: /Marcar|Consumida/ }).first();
  const estabaMarcada = (await primera.getAttribute('aria-pressed')) === 'true';
  await primera.click();
  await expect(primera).toHaveAttribute('aria-pressed', String(!estabaMarcada));
});
