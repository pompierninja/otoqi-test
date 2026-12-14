import { HttpResponse } from 'msw';

// The session code reads an error's status alone, so its body would prove nothing more.
export function emptyResponse(status: number): HttpResponse<null> {
  return new HttpResponse(null, { status });
}
