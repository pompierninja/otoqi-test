import { HttpStatus } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { OpenAPIObject, SecuritySchemeObject } from '@nestjs/swagger';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { API_ROOT, DOCS_JSON_PATH, DOCS_PATH } from '../src/app.constants.js';
import { LINK_HEADER, TOTAL_COUNT_HEADER } from '../src/common/pagination/pagination.constants.js';
import { AuthPath, REFRESH_COOKIE } from '../src/modules/auth/auth.constants.js';
import type { ListTransportsQuery } from '../src/modules/transports/dto/list-transports.query.js';
import {
  SEARCH_MAX_LENGTH,
  TRANSPORT_ID_PARAM,
  TRANSPORTS_ROUTE,
} from '../src/modules/transports/transports.constants.js';
import { createTestApp } from './app.factory.js';
import { authPath } from './helpers.js';

// Any origin will do: the page's scripts must resolve to the same one.
const DOCS_PAGE = new URL(`/${DOCS_PATH}`, 'http://localhost');
const HTML_MEDIA_TYPE = 'text/html';
const JAVASCRIPT_MEDIA_TYPE = /^(text|application)\/javascript$/;
const CONTENT_SECURITY_POLICY = 'Content-Security-Policy';
// helmet's default: scripts from the page's own origin only, and no inline script.
const SAME_ORIGIN_SCRIPTS = "script-src 'self'";
const SCRIPT_TAG = /<script\b[^>]*>/g;
const SCRIPT_SOURCE = /\bsrc=["']([^"']+)["']/;
const ANY_VALUE: unknown = expect.anything();

const BEARER_SCHEME = {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
} satisfies SecuritySchemeObject;
const REFRESH_COOKIE_SCHEME = {
  type: 'apiKey',
  in: 'cookie',
  name: REFRESH_COOKIE.name,
} satisfies SecuritySchemeObject;

const TRANSPORTS_PATH = `${API_ROOT}/${TRANSPORTS_ROUTE}`;
// OpenAPI writes a path parameter in braces, where the route writes `:id`.
const TRANSPORT_PATH = `${TRANSPORTS_PATH}/{${TRANSPORT_ID_PARAM}}`;
const SEARCH_PARAMETER = {
  name: 'q' satisfies keyof ListTransportsQuery,
  in: 'query',
  schema: { maxLength: SEARCH_MAX_LENGTH },
};

// Every route the controllers serve, named by the constants the controllers read.
const ROUTES: { method: 'get' | 'post' | 'patch'; path: string }[] = [
  ...Object.values(AuthPath).map((path) => ({ method: 'post' as const, path: authPath(path) })),
  { method: 'get', path: TRANSPORTS_PATH },
  { method: 'patch', path: TRANSPORT_PATH },
];

describe('openapi', () => {
  let app: NestExpressApplication;

  const get = (path: string) => request(app.getHttpServer()).get(path);
  const readDocument = async () =>
    (await get(`/${DOCS_JSON_PATH}`).expect(HttpStatus.OK)).body as OpenAPIObject;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it.each(ROUTES)('documents every route: $method $path', async ({ method, path }) => {
    const { paths } = await readDocument();

    expect(paths[path]?.[method]).toBeDefined();
  });

  it('declares the bearer and the refresh cookie security schemes', async () => {
    const { components } = await readDocument();

    expect(Object.values(components?.securitySchemes ?? {})).toEqual(
      expect.arrayContaining([BEARER_SCHEME, REFRESH_COOKIE_SCHEME]),
    );
  });

  it("documents the transport list's two headers", async () => {
    const { paths } = await readDocument();

    expect(paths[TRANSPORTS_PATH]?.get?.responses[HttpStatus.OK]).toMatchObject({
      headers: { [TOTAL_COUNT_HEADER]: ANY_VALUE, [LINK_HEADER]: ANY_VALUE },
    });
  });

  it("documents the transport list's search with its maximum length", async () => {
    const { paths } = await readDocument();
    const search = paths[TRANSPORTS_PATH]?.get?.parameters?.find(
      (parameter) => 'name' in parameter && parameter.name === SEARCH_PARAMETER.name,
    );

    expect(search).toMatchObject(SEARCH_PARAMETER);
  });

  it("serves Swagger UI and its scripts under helmet's CSP", async () => {
    const page = await get(DOCS_PAGE.pathname);

    expect(page.status).toBe(HttpStatus.OK);
    expect(page.type).toBe(HTML_MEDIA_TYPE);
    expect(page.get(CONTENT_SECURITY_POLICY)?.split(';')).toContain(SAME_ORIGIN_SCRIPTS);
    const scripts = [...page.text.matchAll(SCRIPT_TAG)].map(([tag]) => scriptUrl(tag));
    expect(scripts).not.toHaveLength(0);
    for (const script of scripts) {
      expect(script.origin).toBe(DOCS_PAGE.origin);
      const response = await get(script.pathname);
      expect(response.status).toBe(HttpStatus.OK);
      // nosniff, from helmet too, blocks a script served under any other type.
      expect(response.type).toMatch(JAVASCRIPT_MEDIA_TYPE);
    }
  });
});

function scriptUrl(tag: string): URL {
  const source = SCRIPT_SOURCE.exec(tag)?.[1];
  if (source === undefined) {
    throw new Error(`An inline script, which the CSP blocks: ${tag}`);
  }
  return new URL(source, DOCS_PAGE);
}
