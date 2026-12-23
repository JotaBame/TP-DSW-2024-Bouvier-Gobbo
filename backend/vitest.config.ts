import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Los tests de integración usan la base de pruebas (DATABASE_URL_TEST).
    env: { NODE_ENV: 'test' },
    include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
    // Una sola base de pruebas: los archivos corren de a uno.
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 60000,
  },
});
