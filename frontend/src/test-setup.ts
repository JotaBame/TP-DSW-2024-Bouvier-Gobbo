import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Sin "globals" de vitest, Testing Library no limpia sola entre tests: se hace acá.
afterEach(cleanup);
