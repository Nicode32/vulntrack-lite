import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite runs the React app in development and builds it for production.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // The "proxy" forwards any request starting with /api to the backend.
    // The browser thinks everything comes from one address, so we don't
    // need CORS settings on the backend.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
  // Settings for the frontend tests (Vitest)
  test: {
    environment: 'jsdom', // a fake browser, so components can render in tests
    setupFiles: './src/setupTests.js',
  },
});
