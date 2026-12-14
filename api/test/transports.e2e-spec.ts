import { HttpStatus } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from 'vitest';
import { API_ROOT } from '../src/app.constants.js';
import { ERROR_MESSAGES } from '../src/common/errors/error-messages.js';
import { DEMO_USERS } from '../src/database/demo-users.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { Country, Role, TransportStatus } from '../src/generated/prisma/enums.js';
import { TRANSPORTS_ROUTE } from '../src/modules/transports/transports.constants.js';
import { createTestApp } from './app.factory.js';
import { BRIEF_DISTRIBUTION, BRIEF_TRANSPORT_COUNT } from './dataset.constants.js';
import { authorization, loginAs } from './helpers.js';
import type { TransportJson } from './types/transport-json.js';

const TRANSPORTS_PATH = `${API_ROOT}/${TRANSPORTS_ROUTE}`;
const ANY_STRING: unknown = expect.any(String);
// How JSON writes a Date: ISO 8601, in UTC, to the millisecond.
const ISO_8601_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const TRANSPORT_SHAPE: Record<keyof TransportJson, unknown> = {
  id: ANY_STRING,
  vehicle_plate: ANY_STRING,
  from_location: ANY_STRING,
  to_location: ANY_STRING,
  driver_name: ANY_STRING,
  status: expect.toBeOneOf(Object.values(TransportStatus)),
  scheduled_at: expect.stringMatching(ISO_8601_UTC),
  country: expect.toBeOneOf(Object.values(Country)),
};

describe('transports', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let viewerToken: string;

  const list = (token: string, query: object = {}) =>
    request(app.getHttpServer()).get(TRANSPORTS_PATH).query(query).set(authorization(token));
  const listed = async (query: object = {}) =>
    (await list(viewerToken, query).expect(HttpStatus.OK)).body as TransportJson[];

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    ({ token: viewerToken } = await loginAs(app, Role.viewer));
  });

  afterAll(async () => {
    await app.close();
  });

  it.each(DEMO_USERS)(
    "lists the 230 transports for both roles, each with exactly the dataset's eight fields, ordered by scheduled_at then id: $role",
    async ({ role }) => {
      const { token } = await loginAs(app, role);

      const response = await list(token);

      expect(response.status).toBe(HttpStatus.OK);
      const transports = response.body as TransportJson[];
      expect(transports).toHaveLength(BRIEF_TRANSPORT_COUNT);
      for (const transport of transports) {
        expect(transport).toStrictEqual(TRANSPORT_SHAPE);
      }
      // Every instant is written in the one format above, so instants sort as text.
      const orderKeys = transports.map(({ scheduled_at, id }) => `${scheduled_at} ${id}`);
      expect(orderKeys).toEqual(orderKeys.toSorted());
    },
  );

  it('filters by country', async () => {
    const [all, french] = await Promise.all([listed(), listed({ country: Country.FR })]);

    expect(french).toHaveLength(BRIEF_DISTRIBUTION.FR);
    expect(french).toEqual(all.filter(({ country }) => country === Country.FR));
  });

  it('filters by status', async () => {
    const [all, atRisk] = await Promise.all([listed(), listed({ status: TransportStatus.atRisk })]);

    expect(atRisk).not.toHaveLength(0);
    expect(atRisk).toEqual(all.filter(({ status }) => status === TransportStatus.atRisk));
  });

  it('combines both filters', async () => {
    const filters = { status: TransportStatus.inGoing, country: Country.FR };

    const [all, matching] = await Promise.all([listed(), listed(filters)]);

    expect(matching).not.toHaveLength(0);
    expect(matching).toEqual(
      all.filter(({ status, country }) => status === filters.status && country === filters.country),
    );
  });

  it.each([
    { name: 'an unknown status', query: { status: 'atrisk' } },
    { name: 'an unknown country', query: { country: 'GB' } },
    {
      name: 'a repeated filter',
      query: { status: [TransportStatus.Start, TransportStatus.Finish] },
    },
    { name: 'an unknown parameter', query: { foo: '1' } },
  ])('answers an unknown value or parameter with 400: $name', async ({ query }) => {
    const response = await list(viewerToken, query);

    expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    expect(response.body).toEqual({ error: ANY_STRING });
  });

  it('answers no match with an empty array', async () => {
    // Every status has transports in every country: this test empties one pair, then refills it.
    const noMatch = { status: TransportStatus.atRisk, country: Country.DE };
    const moved = await prisma.transport.updateManyAndReturn({
      where: noMatch,
      data: { status: TransportStatus.Finish },
      select: { id: true },
    });
    onTestFinished(async () => {
      await prisma.transport.updateMany({
        where: { id: { in: moved.map(({ id }) => id) } },
        data: { status: noMatch.status },
      });
    });

    const response = await list(viewerToken, noMatch);

    expect(response.status).toBe(HttpStatus.OK);
    expect(response.body).toEqual([]);
  });

  it('refuses a request without a token with 401', async () => {
    const response = await request(app.getHttpServer()).get(TRANSPORTS_PATH);

    expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
    expect(response.text).toBe(JSON.stringify({ error: ERROR_MESSAGES.unauthorized }));
  });
});
