// Adds handy checks like expect(element).toBeInTheDocument() to every test,
// and cleans up rendered components after each test.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => cleanup());
