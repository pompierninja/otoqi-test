import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http as mockHttp } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { API_BASE, HttpStatus } from '../../../shared/api/api.constants';
import { emptyResponse } from '../../../test/emptyResponse';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { server } from '../../../test/server';
import { AuthPath } from '../auth.constants';
import { AUTH_ERRORS, LOGIN_COPY } from '../auth.copy';
import { LoginPage } from './LoginPage';

const LOGIN_URL = `${API_BASE}${AuthPath.Login}`;
const REFRESH_URL = `${API_BASE}${AuthPath.Refresh}`;
const EMAIL = 'admin@otoqi.com';
const PASSWORD = 'wrong-password';

describe('LoginPage', () => {
  it.each([
    [AUTH_ERRORS.invalidCredentials, HttpStatus.Unauthorized, true],
    [AUTH_ERRORS.invalidCredentials, HttpStatus.BadRequest, true],
    [AUTH_ERRORS.tooManyAttempts, HttpStatus.TooManyRequests, false],
    [AUTH_ERRORS.generic, HttpStatus.InternalServerError, false],
  ])('shows "%s" on %i, the fields marked invalid: %s', async (message, status, invalid) => {
    const refresh = vi.fn(() => emptyResponse(HttpStatus.Unauthorized));
    server.use(
      mockHttp.post(LOGIN_URL, () => emptyResponse(status)),
      mockHttp.post(REFRESH_URL, refresh),
    );
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.type(screen.getByLabelText(LOGIN_COPY.email), EMAIL);
    await user.type(screen.getByLabelText(LOGIN_COPY.password), PASSWORD);
    await user.click(screen.getByRole('button', { name: LOGIN_COPY.submit }));

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    // Only rejected credentials are the fields' fault: a throttle or a server error is not.
    expect(screen.getByLabelText(LOGIN_COPY.email)).toHaveAttribute(
      'aria-invalid',
      String(invalid),
    );
    expect(screen.getByLabelText(LOGIN_COPY.password)).toHaveAttribute(
      'aria-invalid',
      String(invalid),
    );
    expect(refresh).not.toHaveBeenCalled();
  });

  it('announces a sign-in error as an alert and focuses the first field', async () => {
    server.use(mockHttp.post(LOGIN_URL, () => emptyResponse(HttpStatus.Unauthorized)));
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);
    const email = screen.getByLabelText(LOGIN_COPY.email);

    await user.type(email, EMAIL);
    await user.type(screen.getByLabelText(LOGIN_COPY.password), PASSWORD);
    await user.click(screen.getByRole('button', { name: LOGIN_COPY.submit }));

    expect(await screen.findByRole('alert')).toHaveTextContent(AUTH_ERRORS.invalidCredentials);
    expect(email).toHaveFocus();
    expect(email).toBeInvalid();
  });
});
