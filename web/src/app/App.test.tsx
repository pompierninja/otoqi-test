import { screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { HttpResponse, http as mockHttp } from 'msw';
import type { Location } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthPath } from '../features/auth/auth.constants';
import { AUTH_ERRORS, LOGIN_COPY, LOGOUT_COPY, ROLE_LABEL } from '../features/auth/auth.copy';
import { Role } from '../features/auth/types/role';
import { TRANSPORTS_PATH } from '../features/transports/transports.constants';
import { TRANSPORTS_COPY } from '../features/transports/transports.copy';
import { Country } from '../features/transports/types/country';
import type { TransportFilters } from '../features/transports/types/transportFilters';
import { API_BASE, HttpStatus } from '../shared/api/api.constants';
import { TOTAL_COUNT_HEADER } from '../shared/pagination/pagination.constants';
import { UI_COPY } from '../shared/ui/ui.copy';
import { emptyResponse } from '../test/emptyResponse';
import { renderWithProviders } from '../test/renderWithProviders';
import { server } from '../test/server';
import { ADMIN_SESSION } from '../test/sessions';
import { AppPath, NEXT_PARAM } from './app.constants';
import { BOOT_COPY, HOME_COPY } from './app.copy';
import { appRoutes } from './routes';

const LOGIN_URL = `${API_BASE}${AuthPath.Login}`;
const REFRESH_URL = `${API_BASE}${AuthPath.Refresh}`;
const LOGOUT_URL = `${API_BASE}${AuthPath.Logout}`;
const TRANSPORTS_URL = `${API_BASE}${TRANSPORTS_PATH}`;
const CREDENTIALS = { email: 'admin@otoqi.com', password: 'Admin2024!' };
const PREVIOUS_USER_QUERY_KEY = ['previous-user-data'];
const ROOT = '/';
const UNKNOWN_PATH = '/nowhere';
const OFF_SITE = '//evil.com';
const DEEP_LINK = `${AppPath.Transports}?${new URLSearchParams({ country: Country.FR } satisfies TransportFilters)}`;

// As main.tsx renders it: StrictMode runs the boot effect twice.
function renderApp(url: string = ROOT) {
  return renderWithProviders(appRoutes, { url, reactStrictMode: true });
}

function restoreAdminSession() {
  const refresh = vi.fn(() => HttpResponse.json(ADMIN_SESSION));
  server.use(mockHttp.post(REFRESH_URL, refresh));
  return refresh;
}

function refuseRestore(): void {
  server.use(mockHttp.post(REFRESH_URL, () => emptyResponse(HttpStatus.Unauthorized)));
}

function acceptLogin(): void {
  server.use(mockHttp.post(LOGIN_URL, () => HttpResponse.json(ADMIN_SESSION)));
}

async function signIn(user: UserEvent): Promise<void> {
  await user.type(await screen.findByLabelText(LOGIN_COPY.email), CREDENTIALS.email);
  await user.type(screen.getByLabelText(LOGIN_COPY.password), CREDENTIALS.password);
  await user.click(screen.getByRole('button', { name: LOGIN_COPY.submit }));
}

function urlOf({ pathname, search }: Location): string {
  return `${pathname}${search}`;
}

function loginUrl(next: string): string {
  return `${AppPath.Login}?${new URLSearchParams({ [NEXT_PARAM]: next })}`;
}

describe('App', () => {
  // The shell lists the transports; these tests are about the session, so the list is empty.
  beforeEach(() => {
    server.use(
      mockHttp.get(TRANSPORTS_URL, () =>
        HttpResponse.json([], { headers: { [TOTAL_COUNT_HEADER]: String(0) } }),
      ),
    );
  });

  it('signs in and shows the shell', async () => {
    // The login waits for the test's go, so the button can be seen while it is pending.
    let answerLogin = (): void => undefined;
    const loginAnswered = new Promise<void>((resolve) => {
      answerLogin = resolve;
    });
    const sentCredentials: unknown[] = [];
    refuseRestore();
    server.use(
      mockHttp.post(LOGIN_URL, async ({ request }) => {
        sentCredentials.push(await request.json());
        await loginAnswered;
        return HttpResponse.json(ADMIN_SESSION);
      }),
    );
    const user = userEvent.setup();
    const { router } = renderApp();

    await signIn(user);

    // It waits with the focus on it, and a second press sends nothing.
    const submitting = screen.getByRole('button', { name: LOGIN_COPY.submitting });
    expect(submitting).toHaveAttribute('aria-disabled', 'true');
    expect(submitting).toHaveFocus();
    await user.keyboard('{Enter}');
    answerLogin();
    expect(await screen.findByRole('button', { name: LOGOUT_COPY.logOut })).toBeInTheDocument();
    expect(screen.getByText(ROLE_LABEL[Role.Admin])).toBeInTheDocument();
    expect(sentCredentials).toEqual([CREDENTIALS]);
    expect(router.state.location.pathname).toBe(AppPath.Home);
  });

  it('sends a link opened signed out to the login page, then back to it once signed in', async () => {
    refuseRestore();
    acceptLogin();
    const user = userEvent.setup();
    const { router } = renderApp(DEEP_LINK);

    expect(await screen.findByRole('button', { name: LOGIN_COPY.submit })).toBeInTheDocument();
    expect(urlOf(router.state.location)).toBe(loginUrl(DEEP_LINK));

    await signIn(user);

    await waitFor(() => expect(urlOf(router.state.location)).toBe(DEEP_LINK));
    expect(await screen.findByRole('button', { name: LOGOUT_COPY.logOut })).toBeInTheDocument();
  });

  it('goes home after sign-in when the page to return to is off the site', async () => {
    refuseRestore();
    acceptLogin();
    const user = userEvent.setup();
    const { router } = renderApp(loginUrl(OFF_SITE));

    await signIn(user);

    await waitFor(() => expect(urlOf(router.state.location)).toBe(AppPath.Home));
  });

  it('sends a signed-in user who opens the login page home', async () => {
    restoreAdminSession();
    const { router } = renderApp(AppPath.Login);

    expect(await screen.findByRole('button', { name: LOGOUT_COPY.logOut })).toBeInTheDocument();
    expect(urlOf(router.state.location)).toBe(AppPath.Home);
    expect(screen.queryByRole('button', { name: LOGIN_COPY.submit })).not.toBeInTheDocument();
  });

  it.each([
    ['the root', ROOT],
    ['an unknown path', UNKNOWN_PATH],
  ])('sends %s home', async (_case, url) => {
    restoreAdminSession();
    const { router } = renderApp(url);

    expect(await screen.findByRole('button', { name: LOGOUT_COPY.logOut })).toBeInTheDocument();
    expect(urlOf(router.state.location)).toBe(AppPath.Home);
  });

  it('marks the page on screen in the navigation, and titles the tab after it', async () => {
    restoreAdminSession();
    const user = userEvent.setup();
    const { router } = renderApp(AppPath.Transports);
    const transports = await screen.findByRole('link', { name: TRANSPORTS_COPY.title });
    const home = screen.getByRole('link', { name: HOME_COPY.screen });

    expect(transports).toHaveAttribute('aria-current', 'page');
    expect(home).not.toHaveAttribute('aria-current');
    await waitFor(() => expect(document.title).toBe(UI_COPY.documentTitle(TRANSPORTS_COPY.title)));

    await user.click(home);

    expect(urlOf(router.state.location)).toBe(AppPath.Home);
    expect(home).toHaveAttribute('aria-current', 'page');
    expect(transports).not.toHaveAttribute('aria-current');
    await waitFor(() => expect(document.title).toBe(UI_COPY.documentTitle(HOME_COPY.screen)));
  });

  it("clears the previous user's cached data at login", async () => {
    refuseRestore();
    acceptLogin();
    const user = userEvent.setup();
    const { queryClient } = renderApp();
    queryClient.setQueryData(PREVIOUS_USER_QUERY_KEY, CREDENTIALS.email);

    await signIn(user);

    expect(await screen.findByRole('button', { name: LOGOUT_COPY.logOut })).toBeInTheDocument();
    expect(queryClient.getQueryData(PREVIOUS_USER_QUERY_KEY)).toBeUndefined();
  });

  it('restores the session at boot without showing the login page, on the page opened', async () => {
    const refresh = restoreAdminSession();
    const { router } = renderApp(DEEP_LINK);

    expect(screen.queryByRole('button', { name: LOGIN_COPY.submit })).not.toBeInTheDocument();
    expect(await screen.findByRole('button', { name: LOGOUT_COPY.logOut })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: LOGIN_COPY.submit })).not.toBeInTheDocument();
    expect(urlOf(router.state.location)).toBe(DEEP_LINK);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('shows the loader once a restore takes a moment', async () => {
    // The restore waits for the test's go, so the loader can be seen while it runs.
    let answerRefresh = (): void => undefined;
    const refreshAnswered = new Promise<void>((resolve) => {
      answerRefresh = resolve;
    });
    server.use(
      mockHttp.post(REFRESH_URL, async () => {
        await refreshAnswered;
        return HttpResponse.json(ADMIN_SESSION);
      }),
    );
    renderApp();

    // Blank at first, so a quick restore never flashes the loader.
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(await screen.findByText(BOOT_COPY.loading)).toBeInTheDocument();
    answerRefresh();
    expect(await screen.findByRole('button', { name: LOGOUT_COPY.logOut })).toBeInTheDocument();
    expect(screen.queryByText(BOOT_COPY.loading)).not.toBeInTheDocument();
  });

  it('shows the login page at boot when the refresh is refused', async () => {
    refuseRestore();
    renderApp();

    expect(await screen.findByRole('button', { name: LOGIN_COPY.submit })).toBeInTheDocument();
  });

  it.each([
    { name: 'a server error', answer: () => emptyResponse(HttpStatus.InternalServerError) },
    { name: 'a lost connection', answer: () => HttpResponse.error() },
  ])(
    'says the service is unavailable when the boot restore fails with $name',
    async ({ answer }) => {
      const refresh = vi.fn(answer);
      server.use(mockHttp.post(REFRESH_URL, refresh));
      renderApp(DEEP_LINK);

      expect(await screen.findByRole('alert')).toHaveTextContent(BOOT_COPY.unavailable);
      expect(screen.queryByRole('button', { name: LOGIN_COPY.submit })).not.toBeInTheDocument();
      expect(refresh).toHaveBeenCalledOnce();
    },
  );

  it('retries the restore with the focus kept on Retry, then opens the page asked for', async () => {
    // The second restore waits for the test's go, so the pending Retry can be seen.
    let answerRetry = (): void => undefined;
    const retryAnswered = new Promise<void>((resolve) => {
      answerRetry = resolve;
    });
    server.use(
      mockHttp.post(REFRESH_URL, () => emptyResponse(HttpStatus.InternalServerError), {
        once: true,
      }),
      mockHttp.post(REFRESH_URL, async () => {
        await retryAnswered;
        return HttpResponse.json(ADMIN_SESSION);
      }),
    );
    const user = userEvent.setup();
    const { router } = renderApp(DEEP_LINK);

    await user.click(await screen.findByRole('button', { name: BOOT_COPY.retry }));

    const retrying = screen.getByRole('button', { name: BOOT_COPY.retrying });
    expect(retrying).toHaveFocus();
    expect(retrying).toHaveAttribute('aria-disabled', 'true');
    answerRetry();
    expect(await screen.findByRole('button', { name: LOGOUT_COPY.logOut })).toBeInTheDocument();
    expect(urlOf(router.state.location)).toBe(DEEP_LINK);
  });

  it('stays on the unavailable screen when the retry fails too', async () => {
    const refresh = vi.fn(() => emptyResponse(HttpStatus.InternalServerError));
    server.use(mockHttp.post(REFRESH_URL, refresh));
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole('button', { name: BOOT_COPY.retry }));

    expect(await screen.findByRole('button', { name: BOOT_COPY.retry })).toHaveFocus();
    expect(screen.getByRole('alert')).toHaveTextContent(BOOT_COPY.unavailable);
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('shows no notice on a first visit', async () => {
    refuseRestore();
    renderApp();

    expect(await screen.findByRole('button', { name: LOGIN_COPY.submit })).toBeInTheDocument();
    expect(screen.queryByText(LOGIN_COPY.sessionEnded)).not.toBeInTheDocument();
  });

  it('tells a user whose session ended to sign in again, and keeps their page', async () => {
    // The boot restores a session; the API then refuses its token and its renewal.
    server.use(
      mockHttp.post(REFRESH_URL, () => HttpResponse.json(ADMIN_SESSION), { once: true }),
      mockHttp.post(REFRESH_URL, () => emptyResponse(HttpStatus.Unauthorized)),
      mockHttp.get(TRANSPORTS_URL, () => emptyResponse(HttpStatus.Unauthorized)),
    );
    const { router } = renderApp(DEEP_LINK);

    expect(await screen.findByRole('alert')).toHaveTextContent(LOGIN_COPY.sessionEnded);
    expect(screen.getByRole('button', { name: LOGIN_COPY.submit })).toBeInTheDocument();
    expect(urlOf(router.state.location)).toBe(loginUrl(DEEP_LINK));
  });

  it('lands on the login page after logout, with no page to return to', async () => {
    restoreAdminSession();
    const logout = vi.fn(() => emptyResponse(HttpStatus.NoContent));
    server.use(mockHttp.post(LOGOUT_URL, logout));
    const user = userEvent.setup();
    const { router } = renderApp(DEEP_LINK);

    await user.click(await screen.findByRole('button', { name: LOGOUT_COPY.logOut }));

    expect(await screen.findByRole('button', { name: LOGIN_COPY.submit })).toBeInTheDocument();
    expect(urlOf(router.state.location)).toBe(AppPath.Login);
    expect(screen.queryByText(LOGIN_COPY.sessionEnded)).not.toBeInTheDocument();
    expect(logout).toHaveBeenCalledOnce();
  });

  it('keeps the shell and shows the error when logout fails', async () => {
    restoreAdminSession();
    server.use(mockHttp.post(LOGOUT_URL, () => emptyResponse(HttpStatus.InternalServerError)));
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole('button', { name: LOGOUT_COPY.logOut }));

    expect(await screen.findByRole('alert')).toHaveTextContent(AUTH_ERRORS.generic);
    expect(screen.getByRole('button', { name: LOGOUT_COPY.logOut })).toHaveAttribute(
      'aria-disabled',
      'false',
    );
  });
});
