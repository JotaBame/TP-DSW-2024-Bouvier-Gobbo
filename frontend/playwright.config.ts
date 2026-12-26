// Test end-to-end: abre la app en un navegador de verdad.
// Antes de correrlo: backend levantado con los datos demo (pnpm --filter backend seeder:run).
import { defineConfig, devices } from '@playwright/test';

/** Dirección del front mientras corre el test. */
const URL_FRONT = 'http://localhost:5173';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: URL_FRONT, locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires' },
  // CHROME_PATH: para usar un Chrome que ya esté instalado en vez del que descarga Playwright (opcional).
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], launchOptions: { executablePath: process.env.CHROME_PATH || undefined } } }],
  webServer: { command: 'pnpm dev', url: URL_FRONT, reuseExistingServer: true },
});
