import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const API_PATH = '/api';
const DEFAULT_API_PROXY_TARGET = 'http://localhost:3000';
const REACT_CHUNK = {
  name: 'react',
  test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
  priority: 1,
};
const LIBRARIES_CHUNK = { name: 'libraries', test: /node_modules/ };
// Dates show in the viewer's zone, so tests pin one, the same on every machine and in CI.
const TEST_TIME_ZONE = 'Europe/Paris';

// The browser only calls its own origin, so the refresh cookie stays first-party.
const proxy = { [API_PATH]: process.env.API_PROXY_TARGET ?? DEFAULT_API_PROXY_TARGET };

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
  build: {
    // A data: URI asset would be blocked by the production CSP.
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: {
        // Cached apart from the app; React's own file keeps each under Vite's 500 kB warning.
        codeSplitting: { groups: [REACT_CHUNK, LIBRARIES_CHUNK] },
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    env: { TZ: TEST_TIME_ZONE },
  },
});
