import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const API_PATH = '/api';
const DEFAULT_API_PROXY_TARGET = 'http://localhost:3000';

// The browser only calls its own origin, so the refresh cookie stays first-party.
const proxy = { [API_PATH]: process.env.API_PROXY_TARGET ?? DEFAULT_API_PROXY_TARGET };

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
  // A data: URI asset would be blocked by the production CSP.
  build: { assetsInlineLimit: 0 },
});
