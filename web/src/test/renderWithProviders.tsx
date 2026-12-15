import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement } from 'react';
import { createMemoryRouter, type RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { setSession } from '../features/auth/session/sessionStore';
import type { Session } from '../features/auth/types/session';

const ANY_PATH = '*';
const START_URL = '/';

// A fresh client per test, so no test reads another's cache; a failed query fails at once. A
// session, when given, is signed in before the first render.
export function renderWithProviders(
  ui: ReactElement | RouteObject[],
  {
    session,
    url = START_URL,
    ...options
  }: RenderOptions & { session?: Session; url?: string } = {},
) {
  if (session) {
    setSession(session);
  }
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const routes = Array.isArray(ui) ? ui : [{ path: ANY_PATH, element: ui }];
  const router = createMemoryRouter(routes, { initialEntries: [url] });
  return {
    queryClient,
    router,
    ...render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
      options,
    ),
  };
}
