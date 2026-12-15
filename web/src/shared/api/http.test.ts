import { HttpResponse, http as mockHttp } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../../test/server';
import { API_BASE, CONTENT_TYPE_HEADER, HttpStatus, JSON_MEDIA_TYPE } from './api.constants';
import { ApiError } from './apiError';
import { http } from './http';

const PATH = '/resource';
const RESOURCE_URL = `${API_BASE}${PATH}`;
const RESOURCE = { id: 'TRP-001' };
const COUNT_HEADER = 'X-Total-Count';
const COUNT = '230';
const FORBIDDEN_MESSAGE = 'Forbidden — admin role required';
const BAD_GATEWAY = 'Bad Gateway';

describe('http', () => {
  it('returns the parsed body', async () => {
    server.use(mockHttp.get(RESOURCE_URL, () => HttpResponse.json(RESOURCE)));

    await expect(http(PATH)).resolves.toMatchObject({ body: RESOURCE });
  });

  it('sends a JSON body with its content type', async () => {
    server.use(
      mockHttp.post(RESOURCE_URL, async ({ request }) =>
        HttpResponse.json({
          contentType: request.headers.get(CONTENT_TYPE_HEADER),
          body: await request.json(),
        }),
      ),
    );

    const { body } = await http(PATH, { method: 'POST', body: JSON.stringify(RESOURCE) });

    expect(body).toEqual({ contentType: JSON_MEDIA_TYPE, body: RESOURCE });
  });

  it("returns the response's headers with its body", async () => {
    server.use(
      mockHttp.get(RESOURCE_URL, () =>
        HttpResponse.json(RESOURCE, { headers: { [COUNT_HEADER]: COUNT } }),
      ),
    );

    const { body, headers } = await http(PATH);

    expect(body).toEqual(RESOURCE);
    expect(headers.get(COUNT_HEADER)).toBe(COUNT);
  });

  it('returns undefined for 204', async () => {
    server.use(
      mockHttp.post(RESOURCE_URL, () => new HttpResponse(null, { status: HttpStatus.NoContent })),
    );

    const { body } = await http(PATH, { method: 'POST' });

    expect(body).toBeUndefined();
  });

  it("throws an ApiError with the status and the server's message", async () => {
    server.use(
      mockHttp.get(RESOURCE_URL, () =>
        HttpResponse.json({ error: FORBIDDEN_MESSAGE }, { status: HttpStatus.Forbidden }),
      ),
    );

    await expect(http(PATH)).rejects.toStrictEqual(
      new ApiError(HttpStatus.Forbidden, FORBIDDEN_MESSAGE),
    );
  });

  it('keeps the status of an error whose body is not JSON', async () => {
    server.use(
      mockHttp.get(
        RESOURCE_URL,
        () => new HttpResponse(null, { status: HttpStatus.BadGateway, statusText: BAD_GATEWAY }),
      ),
    );

    await expect(http(PATH)).rejects.toStrictEqual(
      new ApiError(HttpStatus.BadGateway, BAD_GATEWAY),
    );
  });
});
