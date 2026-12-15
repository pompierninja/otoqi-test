import '@fontsource-variable/dm-sans/opsz.css';
import './shared/styles/tokens.css';
import './shared/styles/base.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { appRoutes } from './app/routes';
import { shouldRetryQuery } from './shared/api/shouldRetryQuery';

const ROOT_ELEMENT_ID = 'root';

const rootElement = document.getElementById(ROOT_ELEMENT_ID);
if (rootElement === null) {
  throw new Error(`index.html has no #${ROOT_ELEMENT_ID} element`);
}

// One client for the page's life, above both screens: login and logout clear its cache.
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: shouldRetryQuery } } });
// Made once, outside React, as React Router asks of a data router.
const router = createBrowserRouter(appRoutes);

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
