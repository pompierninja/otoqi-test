import { HttpResponse, http as mockHttp } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { API_BASE, HttpStatus } from '../../../shared/api/api.constants';
import { emptyResponse } from '../../../test/emptyResponse';
import { server } from '../../../test/server';
import { authApi } from '../api/authApi';
import { AUTHORIZATION_HEADER, AuthPath, BEARER_SCHEME } from '../auth.constants';
import { Permission } from '../types/permission';
import { Role } from '../types/role';
import type { Session } from '../types/session';
import { authorizedFetch } from './authorizedFetch';
import { getSession, setSession } from './sessionStore';

const PATH = '/resource';
const RESOURCE_URL = `${API_BASE}${PATH}`;
const REFRESH_URL = `${API_BASE}${AuthPath.Refresh}`;
const LOGIN_URL = `${API_BASE}${AuthPath.Login}`;
const RESOURCE = { id: 'TRP-001' };
const COUNT_HEADER = 'X-Total-Count';
const COUNT = '230';
const EMAIL = 'admin@otoqi.com';
const WRONG_PASSWORD = 'wrong-password';
const STALE_SESSION: Session = {
  token: 'stale-token',
  role: Role.Viewer,
  permissions: [Permission.TransportsRead],
};
const FRESH_SESSION: Session = { ...STALE_SESSION, token: 'fresh-token' };

function unauthorized() {
  return emptyResponse(HttpStatus.Unauthorized);
}

function acceptingOnly(token: string) {
  return vi.fn(({ request }: { request: Request }) =>
    request.headers.get(AUTHORIZATION_HEADER) === `${BEARER_SCHEME} ${token}`
      ? HttpResponse.json(RESOURCE, { headers: { [COUNT_HEADER]: COUNT } })
      : unauthorized(),
  );
}

describe('authorizedFetch', () => {
  it('retries once after refreshing on a 401', async () => {
    setSession(STALE_SESSION);
    const resource = acceptingOnly(FRESH_SESSION.token);
    const refresh = vi.fn(() => HttpResponse.json(FRESH_SESSION));
    server.use(mockHttp.get(RESOURCE_URL, resource), mockHttp.post(REFRESH_URL, refresh));

    await expect(authorizedFetch(PATH)).resolves.toMatchObject({ body: RESOURCE });

    expect(refresh).toHaveBeenCalledOnce();
    expect(resource).toHaveBeenCalledTimes(2);
    expect(getSession()).toEqual(FRESH_SESSION);
  });

  it('returns the headers of the response it retried', async () => {
    setSession(STALE_SESSION);
    server.use(
      mockHttp.get(RESOURCE_URL, acceptingOnly(FRESH_SESSION.token)),
      mockHttp.post(REFRESH_URL, () => HttpResponse.json(FRESH_SESSION)),
    );

    const { body, headers } = await authorizedFetch(PATH);

    expect(body).toEqual(RESOURCE);
    expect(headers.get(COUNT_HEADER)).toBe(COUNT);
  });

  it('refreshes once for two concurrent 401s', async () => {
    setSession(STALE_SESSION);
    const refresh = vi.fn(() => HttpResponse.json(FRESH_SESSION));
    server.use(
      mockHttp.get(RESOURCE_URL, acceptingOnly(FRESH_SESSION.token)),
      mockHttp.post(REFRESH_URL, refresh),
    );

    await expect(
      Promise.all([authorizedFetch(PATH), authorizedFetch(PATH)]),
    ).resolves.toMatchObject([{ body: RESOURCE }, { body: RESOURCE }]);

    expect(refresh).toHaveBeenCalledOnce();
  });

  it('treats a second 401 as final', async () => {
    setSession(STALE_SESSION);
    const resource = vi.fn(unauthorized);
    const refresh = vi.fn(() => HttpResponse.json(FRESH_SESSION));
    server.use(mockHttp.get(RESOURCE_URL, resource), mockHttp.post(REFRESH_URL, refresh));

    await expect(authorizedFetch(PATH)).rejects.toMatchObject({
      status: HttpStatus.Unauthorized,
    });

    expect(refresh).toHaveBeenCalledOnce();
    expect(resource).toHaveBeenCalledTimes(2);
  });

  it('clears the session when the refresh is refused', async () => {
    setSession(STALE_SESSION);
    server.use(mockHttp.get(RESOURCE_URL, unauthorized), mockHttp.post(REFRESH_URL, unauthorized));

    await expect(authorizedFetch(PATH)).rejects.toMatchObject({
      status: HttpStatus.Unauthorized,
    });

    expect(getSession()).toBeNull();
  });

  it('keeps the session when the refresh fails with a server error', async () => {
    setSession(STALE_SESSION);
    const refresh = vi.fn(() => emptyResponse(HttpStatus.InternalServerError));
    server.use(mockHttp.get(RESOURCE_URL, unauthorized), mockHttp.post(REFRESH_URL, refresh));

    await expect(authorizedFetch(PATH)).rejects.toMatchObject({
      status: HttpStatus.InternalServerError,
    });

    expect(refresh).toHaveBeenCalledOnce();
    expect(getSession()).toEqual(STALE_SESSION);
  });

  it('keeps the session when the refresh never reaches the API', async () => {
    setSession(STALE_SESSION);
    const refresh = vi.fn(() => HttpResponse.error());
    server.use(mockHttp.get(RESOURCE_URL, unauthorized), mockHttp.post(REFRESH_URL, refresh));

    await expect(authorizedFetch(PATH)).rejects.toBeInstanceOf(TypeError);

    expect(refresh).toHaveBeenCalledOnce();
    expect(getSession()).toEqual(STALE_SESSION);
  });

  it('does not refresh when the login itself answers 401', async () => {
    const refresh = vi.fn(() => HttpResponse.json(FRESH_SESSION));
    server.use(mockHttp.post(LOGIN_URL, unauthorized), mockHttp.post(REFRESH_URL, refresh));

    await expect(authApi.login(EMAIL, WRONG_PASSWORD)).rejects.toMatchObject({
      status: HttpStatus.Unauthorized,
    });

    expect(refresh).not.toHaveBeenCalled();
  });
});
