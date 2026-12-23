// Test end-to-end: abre la app en un navegador de verdad.
// Antes de correrlo: backend levantado con los datos demo (pnpm --filter backend datos:demo).
import { defineConfig, devices } from '@playwright/test';

/** Dirección del front mientras corre el test. */
const URL_FRONT = 'http://localhost:5173';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: URL_FRONT, locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: 'pnpm dev', url: URL_FRONT, reuseExistingServer: true },
});
