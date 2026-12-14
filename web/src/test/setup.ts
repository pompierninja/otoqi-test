import { afterAll, afterEach, beforeAll } from 'vitest';
import { clearSession } from '../features/auth/session/sessionStore';
import { server } from './server';

// jsdom has no Web Locks API. A tab shares one refresh, so it never waits for its own lock:
// granting it at once is what a browser does for a single tab.
Object.defineProperty(navigator, 'locks', {
  value: { request: (_name: string, callback: () => unknown) => Promise.resolve().then(callback) },
});

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  clearSession();
});
afterAll(() => server.close());
