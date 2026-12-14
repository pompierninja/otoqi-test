import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const API_PATH = '/api';
const DEFAULT_API_PROXY_TARGET = 'http://localhost:3000';
const LIBRARIES_CHUNK = 'libraries';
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
        // The libraries change less often than the app: in a file of their own, a deploy of the app
        // leaves them cached, and the page preloads both at once.
        codeSplitting: { groups: [{ name: LIBRARIES_CHUNK, test: /node_modules/ }] },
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
