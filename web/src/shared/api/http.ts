import type { ApiResponse } from '../types/apiResponse';
import type { ErrorBody } from '../types/errorBody';
import { API_BASE, CONTENT_TYPE_HEADER, HttpStatus, JSON_MEDIA_TYPE } from './api.constants';
import { ApiError } from './apiError';

export async function httpResponse<T>(
  path: string,
  init: RequestInit = {},
): Promise<ApiResponse<T>> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined) {
    headers.set(CONTENT_TYPE_HEADER, JSON_MEDIA_TYPE);
  }
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: 'same-origin',
  });
  if (!response.ok) {
    throw new ApiError(response.status, await errorMessage(response));
  }
  return { body: await readBody<T>(response), headers: response.headers };
}

export async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const { body } = await httpResponse<T>(path, init);
  return body;
}

async function readBody<T>(response: Response): Promise<T> {
  if (response.status === HttpStatus.NoContent) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

// A proxy in front of the API (Vite, Netlify) can answer with an empty or HTML body.
async function errorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as ErrorBody;
    return body.error;
  } catch {
    return response.statusText;
  }
}
