// Recorre el caso de uso "Usuario realiza seguimiento" con el usuario demo, en un navegador de verdad.
import { expect, test } from '@playwright/test';

/** Usuario de la dieta Volumen que carga el seeder del backend (backend/src/seeders). */
const DEMO = { email: 'volumen@bizzfitness.local', contraseña: 'Volumen123' };

test('el usuario entra, ve las comidas de hoy en el inicio y marca una', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(DEMO.email);
  await page.getByLabel('Contraseña', { exact: true }).fill(DEMO.contraseña);
  await page.getByRole('button', { name: 'Entrar' }).click();

  await expect(page.getByText('Dieta que seguís', { exact: true })).toBeVisible();
  const primera = page.getByRole('region', { name: 'Comidas de hoy' }).getByRole('button').first();
  const estabaMarcada = (await primera.getAttribute('aria-pressed')) === 'true';
  await primera.click();
  await expect(primera).toHaveAttribute('aria-pressed', String(!estabaMarcada));
});

test('sin cuenta se ven el inicio y los alimentos', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Crear una cuenta' })).toBeVisible();
  await page.getByRole('link', { name: /alimentos/i }).first().click();
  await expect(page.getByRole('heading', { name: 'Alimentos' })).toBeVisible();
  // Hasta que no se escribe algo no sale ningún alimento.
  await page.getByLabel('Buscar', { exact: true }).fill('avena');
  await page.getByRole('link', { name: /^Avena arrollada/ }).click();
  await expect(page.getByRole('heading', { name: 'Avena arrollada' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Variedades/ })).toBeVisible();
});
