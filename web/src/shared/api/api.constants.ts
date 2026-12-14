export const API_BASE = '/api/v1';
// TanStack Query's own default.
export const MAX_QUERY_RETRIES = 3;

export const CONTENT_TYPE_HEADER = 'Content-Type';
export const JSON_MEDIA_TYPE = 'application/json';

// Named numbers, not an enum: they are compared with Response.status, a plain number.
export const HttpStatus = {
  NoContent: 204,
  BadRequest: 400,
  Unauthorized: 401,
  Forbidden: 403,
  NotFound: 404,
  TooManyRequests: 429,
  InternalServerError: 500,
  BadGateway: 502,
} as const;
