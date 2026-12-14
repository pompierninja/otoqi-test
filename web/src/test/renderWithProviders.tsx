import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement } from 'react';
import { setSession } from '../features/auth/session/sessionStore';
import type { Session } from '../features/auth/types/session';

// A fresh client per test, so no test reads another's cache; a failed query fails at once. A
// session, when given, is signed in before the first render.
export function renderWithProviders(
  ui: ReactElement,
  { session, ...options }: RenderOptions & { session?: Session } = {},
) {
  if (session) {
    setSession(session);
  }
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return {
    queryClient,
    ...render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>, options),
  };
}
