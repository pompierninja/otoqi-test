import { HttpStatus } from '../../../shared/api/api.constants';
import { ApiError } from '../../../shared/api/apiError';
import { httpResponse } from '../../../shared/api/http';
import type { ApiResponse } from '../../../shared/types/apiResponse';
import { AUTHORIZATION_HEADER, BEARER_SCHEME } from '../auth.constants';
import { refreshSession } from './refreshSession';
import { getSession } from './sessionStore';

export async function authorizedResponse<T>(
  path: string,
  init: RequestInit = {},
): Promise<ApiResponse<T>> {
  const session = getSession();
  if (session) {
    try {
      return await httpResponse<T>(path, withBearer(init, session.token));
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== HttpStatus.Unauthorized) {
        throw error;
      }
    }
  }
  // The API answers 401 from its guard, before any handler ran: a retry is safe for every method.
  const refreshed = await refreshSession();
  return httpResponse<T>(path, withBearer(init, refreshed.token));
}

export async function authorizedFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const { body } = await authorizedResponse<T>(path, init);
  return body;
}

function withBearer(init: RequestInit, token: string): RequestInit {
  const headers = new Headers(init.headers);
  headers.set(AUTHORIZATION_HEADER, `${BEARER_SCHEME} ${token}`);
  return { ...init, headers };
}
