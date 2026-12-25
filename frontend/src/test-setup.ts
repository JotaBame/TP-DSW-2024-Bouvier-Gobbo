import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Sin los globals de Vitest, Testing Library no limpia sola: se desmonta todo después de cada test.
afterEach(cleanup);
