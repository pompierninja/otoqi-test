import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http as mockHttp } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthPath } from '../features/auth/auth.constants';
import { AUTH_ERRORS, LOGIN_COPY, LOGOUT_COPY, ROLE_LABEL } from '../features/auth/auth.copy';
import { Role } from '../features/auth/types/role';
import { TRANSPORTS_PATH } from '../features/transports/transports.constants';
import { API_BASE, HttpStatus } from '../shared/api/api.constants';
import { TOTAL_COUNT_HEADER } from '../shared/pagination/pagination.constants';
import { emptyResponse } from '../test/emptyResponse';
import { renderWithProviders } from '../test/renderWithProviders';
import { server } from '../test/server';
import { ADMIN_SESSION } from '../test/sessions';
import { App } from './App';

const LOGIN_URL = `${API_BASE}${AuthPath.Login}`;
const REFRESH_URL = `${API_BASE}${AuthPath.Refresh}`;
const LOGOUT_URL = `${API_BASE}${AuthPath.Logout}`;
const TRANSPORTS_URL = `${API_BASE}${TRANSPORTS_PATH}`;
const CREDENTIALS = { email: 'admin@otoqi.com', password: 'Admin2024!' };
const PREVIOUS_USER_QUERY_KEY = ['previous-user-data'];

// As main.tsx renders it: StrictMode runs the boot effect twice.
function renderApp() {
  return renderWithProviders(<App />, { reactStrictMode: true });
}

function restoreAdminSession() {
  const refresh = vi.fn(() => HttpResponse.json(ADMIN_SESSION));
  server.use(mockHttp.post(REFRESH_URL, refresh));
  return refresh;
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
    server.use(
      mockHttp.post(REFRESH_URL, () => emptyResponse(HttpStatus.Unauthorized)),
      mockHttp.post(LOGIN_URL, async ({ request }) => {
        sentCredentials.push(await request.json());
        await loginAnswered;
        return HttpResponse.json(ADMIN_SESSION);
      }),
    );
    const user = userEvent.setup();
    renderApp();

    await user.type(await screen.findByLabelText(LOGIN_COPY.email), CREDENTIALS.email);
    await user.type(screen.getByLabelText(LOGIN_COPY.password), CREDENTIALS.password);
    await user.click(screen.getByRole('button', { name: LOGIN_COPY.submit }));

    // It waits with the focus on it, and a second press sends nothing.
    const submitting = screen.getByRole('button', { name: LOGIN_COPY.submitting });
    expect(submitting).toHaveAttribute('aria-disabled', 'true');
    expect(submitting).toHaveFocus();
    await user.keyboard('{Enter}');
    answerLogin();
    expect(await screen.findByRole('button', { name: LOGOUT_COPY.logOut })).toBeInTheDocument();
    expect(screen.getByText(ROLE_LABEL[Role.Admin])).toBeInTheDocument();
    expect(sentCredentials).toEqual([CREDENTIALS]);
  });

  it("clears the previous user's cached data at login", async () => {
    server.use(
      mockHttp.post(REFRESH_URL, () => emptyResponse(HttpStatus.Unauthorized)),
      mockHttp.post(LOGIN_URL, () => HttpResponse.json(ADMIN_SESSION)),
    );
    const user = userEvent.setup();
    const { queryClient } = renderApp();
    queryClient.setQueryData(PREVIOUS_USER_QUERY_KEY, CREDENTIALS.email);

    await user.type(await screen.findByLabelText(LOGIN_COPY.email), CREDENTIALS.email);
    await user.type(screen.getByLabelText(LOGIN_COPY.password), CREDENTIALS.password);
    await user.click(screen.getByRole('button', { name: LOGIN_COPY.submit }));

    expect(await screen.findByRole('button', { name: LOGOUT_COPY.logOut })).toBeInTheDocument();
    expect(queryClient.getQueryData(PREVIOUS_USER_QUERY_KEY)).toBeUndefined();
  });

  it('restores the session at boot without showing the login page', async () => {
    const refresh = restoreAdminSession();
    renderApp();

    expect(screen.queryByRole('button', { name: LOGIN_COPY.submit })).not.toBeInTheDocument();
    expect(await screen.findByRole('button', { name: LOGOUT_COPY.logOut })).toBeInTheDocument();
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('shows the login page at boot when the refresh is refused', async () => {
    server.use(mockHttp.post(REFRESH_URL, () => emptyResponse(HttpStatus.Unauthorized)));
    renderApp();

    expect(await screen.findByRole('button', { name: LOGIN_COPY.submit })).toBeInTheDocument();
  });

  it('shows no notice on a first visit', async () => {
    server.use(mockHttp.post(REFRESH_URL, () => emptyResponse(HttpStatus.Unauthorized)));
    renderApp();

    expect(await screen.findByRole('button', { name: LOGIN_COPY.submit })).toBeInTheDocument();
    expect(screen.queryByText(LOGIN_COPY.sessionEnded)).not.toBeInTheDocument();
  });

  it('tells a user whose session ended to sign in again', async () => {
    // The boot restores a session; the API then refuses its token and its renewal.
    server.use(
      mockHttp.post(REFRESH_URL, () => HttpResponse.json(ADMIN_SESSION), { once: true }),
      mockHttp.post(REFRESH_URL, () => emptyResponse(HttpStatus.Unauthorized)),
      mockHttp.get(TRANSPORTS_URL, () => emptyResponse(HttpStatus.Unauthorized)),
    );
    renderApp();

    expect(await screen.findByRole('alert')).toHaveTextContent(LOGIN_COPY.sessionEnded);
    expect(screen.getByRole('button', { name: LOGIN_COPY.submit })).toBeInTheDocument();
  });

  it('returns to the login page after logout', async () => {
    restoreAdminSession();
    const logout = vi.fn(() => emptyResponse(HttpStatus.NoContent));
    server.use(mockHttp.post(LOGOUT_URL, logout));
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole('button', { name: LOGOUT_COPY.logOut }));

    expect(await screen.findByRole('button', { name: LOGIN_COPY.submit })).toBeInTheDocument();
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
