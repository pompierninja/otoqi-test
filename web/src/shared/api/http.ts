import type { ApiResponse } from '../types/apiResponse';
import type { ErrorBody } from '../types/errorBody';
import { API_BASE, CONTENT_TYPE_HEADER, HttpStatus, JSON_MEDIA_TYPE } from './api.constants';
import { ApiError } from './apiError';

/** fetch on the API: body and headers back; a non-2xx throws an ApiError with the API's message. */
export async function http<T>(path: string, init: RequestInit = {}): Promise<ApiResponse<T>> {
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

async function readBody<T>(response: Response): Promise<T> {
  if (response.status === HttpStatus.NoContent) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

/** The API's error message, or the status text when a proxy (Vite, Netlify) sent no JSON. */
async function errorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as ErrorBody;
    return body.error;
  } catch {
    return response.statusText;
  }
}
