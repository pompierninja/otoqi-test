import { HttpStatus } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request, { type Response, type Test } from 'supertest';
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from 'vitest';
import { API_ROOT } from '../src/app.constants.js';
import { ERROR_MESSAGES } from '../src/common/errors/error-messages.js';
import {
  CURSOR_ENCODING,
  DEFAULT_PAGE_SIZE,
  LINK_HEADER,
  MAX_PAGE_SIZE,
  MIN_PAGE_SIZE,
  TOTAL_COUNT_HEADER,
} from '../src/common/pagination/pagination.constants.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { Prisma, type Transport } from '../src/generated/prisma/client.js';
import { Country, Role, TransportStatus } from '../src/generated/prisma/enums.js';
import { Permission } from '../src/modules/authorization/permission.enum.js';
import { rolesGranting } from '../src/modules/authorization/role-permissions.js';
import { searchKeys } from '../src/modules/transports/search-key.js';
import {
  SEARCH_MAX_LENGTH,
  TRANSPORTS_ROUTE,
} from '../src/modules/transports/transports.constants.js';
import { DEMO_USERS } from '../src/seed/demo-users.js';
import { createTestApp } from './app.factory.js';
import { BRIEF_DISTRIBUTION, BRIEF_TRANSPORT_COUNT } from './dataset.constants.js';
import { authorization, loginAs, signInNewUser } from './helpers.js';
import type { TransportJson } from './types/transport-json.js';

const TRANSPORTS_PATH = `${API_ROOT}/${TRANSPORTS_ROUTE}`;
// The dataset numbers its transports from TRP-001.
const UNKNOWN_TRANSPORT_ID = 'TRP-000';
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
const TRANSPORT_FIELDS = Object.keys(TRANSPORT_SHAPE) as (keyof TransportJson)[];
const SORT_ORDERS = Object.values(Prisma.SortOrder);

// RFC 8288's form of the one link the API sends.
const NEXT_LINK = /^<([^>]+)>; rel="next"$/;
// A small page that does not divide the list: many ties fall across a page boundary.
const SMALL_PAGE_SIZE = 7;
const HOST_HEADER = 'Host';
const FOREIGN_HOST = 'attacker.example';

// The date, the status and the country are filters or sorts, never searched.
const SEARCHED_FIELDS = [
  'id',
  'vehicle_plate',
  'from_location',
  'to_location',
  'driver_name',
] as const satisfies readonly (keyof TransportJson)[];
const SEARCH_COLUMN: keyof Transport = 'search_text';

// ICU's en-US orders every value of the dataset as the database's en_US.utf8 collation does.
const DATABASE_COLLATION = 'en-US';
const byText = new Intl.Collator(DATABASE_COLLATION).compare;
const byInstant = (a: string, b: string) => Date.parse(a) - Date.parse(b);
const byDeclaration = (values: readonly string[]) => (a: string, b: string) =>
  values.indexOf(a) - values.indexOf(b);
// How Postgres orders each field: text by its collation, an enum in its declared order.
const FIELD_ORDER: Record<keyof TransportJson, (a: string, b: string) => number> = {
  id: byText,
  vehicle_plate: byText,
  from_location: byText,
  to_location: byText,
  driver_name: byText,
  status: byDeclaration(Object.values(TransportStatus)),
  scheduled_at: byInstant,
  country: byDeclaration(Object.values(Country)),
};

describe('transports', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let viewerToken: string;

  const list = (token: string, query: object = {}) =>
    request(app.getHttpServer()).get(TRANSPORTS_PATH).query(query).set(authorization(token));
  const listed = async (query: object = {}) =>
    (await list(viewerToken, query).expect(HttpStatus.OK)).body as TransportJson[];
  const follow = (link: string) =>
    request(app.getHttpServer()).get(link).set(authorization(viewerToken));
  // Every page from the first, through each next link, as a client reads them.
  const walk = async (first: Test): Promise<Response[]> => {
    const page = await first.expect(HttpStatus.OK);
    const next = nextLink(page);
    return next === undefined ? [page] : [page, ...(await walk(follow(next)))];
  };
  const walked = async (query: object = {}) =>
    (await walk(list(viewerToken, query))).flatMap(({ body }) => body as TransportJson[]);
  const update = (token: string, id: string, body: object) =>
    request(app.getHttpServer())
      .patch(`${TRANSPORTS_PATH}/${id}`)
      .set(authorization(token))
      .send(body);

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    ({ token: adminToken } = await loginAs(app, Role.admin));
    ({ token: viewerToken } = await loginAs(app, Role.viewer));
  });

  afterAll(async () => {
    await app.close();
  });

  it.each(DEMO_USERS)(
    'returns the first page of 50 with the total and a next link: $role',
    async ({ role }) => {
      const { token } = await loginAs(app, role);

      const response = await list(token);

      expect(response.status).toBe(HttpStatus.OK);
      const transports = response.body as TransportJson[];
      expect(transports).toHaveLength(DEFAULT_PAGE_SIZE);
      for (const transport of transports) {
        expect(transport).toStrictEqual(TRANSPORT_SHAPE);
      }
      expect(response.get(TOTAL_COUNT_HEADER)).toBe(String(BRIEF_TRANSPORT_COUNT));
      expect(response.get(LINK_HEADER)).toMatch(NEXT_LINK);
    },
  );

  it.each([
    { sort: 'scheduled_at', order: Prisma.SortOrder.asc, limit: DEFAULT_PAGE_SIZE },
    { sort: 'status', order: Prisma.SortOrder.desc, limit: SMALL_PAGE_SIZE },
    { sort: 'driver_name', order: Prisma.SortOrder.asc, limit: SMALL_PAGE_SIZE },
  ] as const)(
    'walks every page once by following the links: $sort $order, $limit a page',
    async (query) => {
      const pages = await walk(list(viewerToken, query));

      expect(pages).toHaveLength(Math.ceil(BRIEF_TRANSPORT_COUNT / query.limit));
      for (const page of pages) {
        expect(page.get(TOTAL_COUNT_HEADER)).toBe(String(BRIEF_TRANSPORT_COUNT));
      }
      const transports = pages.flatMap(({ body }) => body as TransportJson[]);
      expect(new Set(transports.map(({ id }) => id)).size).toBe(BRIEF_TRANSPORT_COUNT);
      expect(transports).toEqual(transports.toSorted(inOrder(query.sort, query.order)));
    },
  );

  it.each(TRANSPORT_FIELDS.flatMap((sort) => SORT_ORDERS.map((order) => ({ sort, order }))))(
    'sorts by every field both ways: $sort $order',
    async ({ sort, order }) => {
      const transports = await walked({ sort, order, limit: MAX_PAGE_SIZE });

      expect(transports).toHaveLength(BRIEF_TRANSPORT_COUNT);
      expect(transports).toEqual(transports.toSorted(inOrder(sort, order)));
    },
  );

  it('keeps the filters across pages', async () => {
    const pages = await walk(list(viewerToken, { country: Country.FR, limit: SMALL_PAGE_SIZE }));

    expect(pages).toHaveLength(Math.ceil(BRIEF_DISTRIBUTION.FR / SMALL_PAGE_SIZE));
    for (const page of pages) {
      expect(page.get(TOTAL_COUNT_HEADER)).toBe(String(BRIEF_DISTRIBUTION.FR));
    }
    const transports = pages.flatMap(({ body }) => body as TransportJson[]);
    expect(transports).toHaveLength(BRIEF_DISTRIBUTION.FR);
    expect(transports.every(({ country }) => country === Country.FR)).toBe(true);
  });

  it('answers the last page without a next link', async () => {
    const pages = await walk(list(viewerToken));

    const [last] = pages.slice(-1);
    expect(last.body).toHaveLength(BRIEF_TRANSPORT_COUNT - (pages.length - 1) * DEFAULT_PAGE_SIZE);
    expect(last.get(LINK_HEADER)).toBeUndefined();
  });

  it('links the next page by its path, whatever the Host header says', async () => {
    const response = await list(viewerToken).set(HOST_HEADER, FOREIGN_HOST);

    expect(nextLink(response)?.startsWith(`${TRANSPORTS_PATH}?`)).toBe(true);
  });

  it.each([
    {
      name: 'its status changed',
      leave: (id: string) =>
        prisma.transport.update({ where: { id }, data: { status: TransportStatus.Finish } }),
    },
    { name: 'it was deleted', leave: (id: string) => prisma.transport.delete({ where: { id } }) },
  ])(
    'continues after the last row of a page once that row has left the list: $name',
    async ({ leave }) => {
      const filter = { status: TransportStatus.atRisk };
      const atRisk = await walked(filter);
      const firstPage = await list(viewerToken, { ...filter, limit: SMALL_PAGE_SIZE });
      const next = nextLink(firstPage) ?? expect.unreachable('The first page links no next page');
      const row = await prisma.transport.findUniqueOrThrow({
        where: { id: atRisk[SMALL_PAGE_SIZE - 1].id },
        // Postgres writes search_text and refuses it in an insert.
        omit: { search_text: true },
      });
      onTestFinished(async () => {
        await prisma.transport.upsert({ where: { id: row.id }, create: row, update: row });
      });
      await leave(row.id);

      const secondPage = await follow(next);

      expect(secondPage.body).toEqual(atRisk.slice(SMALL_PAGE_SIZE, 2 * SMALL_PAGE_SIZE));
    },
  );

  it('filters by country', async () => {
    const [all, french] = await Promise.all([walked(), walked({ country: Country.FR })]);

    expect(french).toHaveLength(BRIEF_DISTRIBUTION.FR);
    expect(french).toEqual(all.filter(({ country }) => country === Country.FR));
  });

  it('filters by status', async () => {
    const [all, atRisk] = await Promise.all([walked(), walked({ status: TransportStatus.atRisk })]);

    expect(atRisk).not.toHaveLength(0);
    expect(atRisk).toEqual(all.filter(({ status }) => status === TransportStatus.atRisk));
  });

  it('combines both filters', async () => {
    const filters = { status: TransportStatus.inGoing, country: Country.FR };

    const [all, matching] = await Promise.all([walked(), walked(filters)]);

    expect(matching).not.toHaveLength(0);
    expect(matching).toEqual(
      all.filter(({ status, country }) => status === filters.status && country === filters.country),
    );
  });

  it.each(['trp-001', 'vx658', '658-CS'])(
    'finds a transport by a fragment of its id or plate, separators and case aside: %s',
    async (q) => {
      const [all, found] = await Promise.all([walked(), walked({ q })]);

      expect(found).not.toHaveLength(0);
      expect(found).toEqual(all.filter(matches(q)));
    },
  );

  it('finds transports by a driver or a place, accents aside', async () => {
    const [all, garcia, accented, hauptbahnhof] = await Promise.all([
      walked(),
      walked({ q: 'garcia' }),
      walked({ q: 'García' }),
      walked({ q: 'hauptbahnhof' }),
    ]);

    expect(garcia).not.toHaveLength(0);
    expect(garcia).toEqual(all.filter(matches('garcia')));
    expect(accented).toEqual(garcia);
    expect(hauptbahnhof).not.toHaveLength(0);
    expect(hauptbahnhof).toEqual(all.filter(matches('hauptbahnhof')));
  });

  it('matches every word, in any order', async () => {
    const [all, found, reversed] = await Promise.all([
      walked(),
      walked({ q: 'muller schwabing' }),
      walked({ q: 'schwabing muller' }),
    ]);

    expect(found).not.toHaveLength(0);
    expect(found).toEqual(all.filter(matches('muller schwabing')));
    expect(reversed).toEqual(found);
  });

  it('never matches a word across two fields', async () => {
    const spanning = 'csbilbao';
    const all = await walked();
    expect(
      all.map(({ vehicle_plate, from_location }) => fold(vehicle_plate + from_location)),
    ).toContainEqual(expect.stringContaining(spanning));

    const response = await list(viewerToken, { q: spanning });

    expect(response.status).toBe(HttpStatus.OK);
    expect(response.body).toEqual([]);
    expect(response.get(TOTAL_COUNT_HEADER)).toBe(String(0));
    expect(response.get(LINK_HEADER)).toBeUndefined();
  });

  it('combines the search with a filter, a sort and the pages', async () => {
    const query = {
      q: 'hauptbahnhof',
      status: TransportStatus.Finish,
      sort: 'driver_name',
      order: Prisma.SortOrder.desc,
      limit: SMALL_PAGE_SIZE,
    } as const;
    const expected = (await walked())
      .filter((transport) => transport.status === query.status && matches(query.q)(transport))
      .toSorted(inOrder(query.sort, query.order));
    expect(expected.length).toBeGreaterThan(SMALL_PAGE_SIZE);

    const pages = await walk(list(viewerToken, query));

    expect(pages).toHaveLength(Math.ceil(expected.length / SMALL_PAGE_SIZE));
    for (const page of pages) {
      expect(page.get(TOTAL_COUNT_HEADER)).toBe(String(expected.length));
    }
    expect(pages.flatMap(({ body }) => body as TransportJson[])).toEqual(expected);
  });

  it.each([
    { name: 'an empty q', query: { q: '' } },
    { name: 'a blank q', query: { q: ' ' } },
    { name: 'a percent sign', query: { q: '%' } },
    { name: 'an underscore', query: { q: '_' } },
    { name: 'a dash', query: { q: '-' } },
    { name: 'a q over the maximum length', query: { q: 'a'.repeat(SEARCH_MAX_LENGTH + 1) } },
    { name: 'a repeated q', query: { q: ['a', 'b'] } },
  ])(
    'rejects a blank, a sign-only, an over-long or a repeated q with 400: $name',
    async ({ query }) => {
      const response = await list(viewerToken, query);

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect(response.body).toEqual({ error: ANY_STRING });
    },
  );

  it('keeps search_text out of every response', async () => {
    const [transport] = await listed();

    const responses = await Promise.all([
      list(viewerToken).expect(HttpStatus.OK),
      list(viewerToken, { q: transport.id }).expect(HttpStatus.OK),
      update(adminToken, transport.id, { status: transport.status }).expect(HttpStatus.OK),
    ]);

    for (const body of responses.flatMap(({ body }) => body as TransportJson | TransportJson[])) {
      expect(body).not.toHaveProperty(SEARCH_COLUMN);
    }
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

  it.each([
    { name: 'a limit under the minimum', query: { limit: MIN_PAGE_SIZE - 1 }, error: ANY_STRING },
    { name: 'a limit over the maximum', query: { limit: MAX_PAGE_SIZE + 1 }, error: ANY_STRING },
    { name: 'a fractional limit', query: { limit: 1.5 }, error: ANY_STRING },
    { name: 'a limit that is not a number', query: { limit: 'ten' }, error: ANY_STRING },
    { name: 'an unknown sort', query: { sort: 'password_hash' }, error: ANY_STRING },
    { name: 'an unknown order', query: { order: 'up' }, error: ANY_STRING },
    {
      name: 'a cursor that is not base64url',
      query: { cursor: '%%%' },
      error: ERROR_MESSAGES.invalidCursor,
    },
    { name: 'an empty cursor', query: { cursor: '' }, error: ERROR_MESSAGES.invalidCursor },
    {
      name: 'a bare transport id',
      query: { cursor: Buffer.from('TRP-001').toString(CURSOR_ENCODING) },
      error: ERROR_MESSAGES.invalidCursor,
    },
  ])(
    'rejects a limit out of bounds, an unknown sort and a malformed cursor with 400: $name',
    async ({ query, error }) => {
      const response = await list(viewerToken, query);

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect(response.body).toEqual({ error });
    },
  );

  it('rejects a cursor cut short or made for another sort with 400', async () => {
    const cursor = cursorOf(await list(viewerToken, { sort: 'driver_name' }));

    const responses = await Promise.all([
      list(viewerToken, { sort: 'driver_name', cursor: cursor.slice(0, cursor.length / 2) }),
      list(viewerToken, { sort: 'scheduled_at', cursor }),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect(response.body).toEqual({ error: ERROR_MESSAGES.invalidCursor });
    }
  });

  it('answers no match with an empty array, a zero total and no next link', async () => {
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
    expect(response.get(TOTAL_COUNT_HEADER)).toBe(String(0));
    expect(response.get(LINK_HEADER)).toBeUndefined();
  });

  it('refuses a request without a token with 401', async () => {
    const response = await request(app.getHttpServer()).get(TRANSPORTS_PATH);

    expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
    expect(response.text).toBe(JSON.stringify({ error: ERROR_MESSAGES.unauthorized }));
  });

  it('lets an admin change a status and keeps it', async () => {
    const [transport] = await listed();
    const status =
      transport.status === TransportStatus.atRisk ? TransportStatus.Finish : TransportStatus.atRisk;
    onTestFinished(async () => {
      await prisma.transport.update({
        where: { id: transport.id },
        data: { status: transport.status },
      });
    });

    const response = await update(adminToken, transport.id, { status });

    expect(response.status).toBe(HttpStatus.OK);
    expect(response.body).toStrictEqual({ ...transport, status });
    const relisted = await listed();
    expect(relisted.find(({ id }) => id === transport.id)).toStrictEqual({ ...transport, status });
  });

  it('accepts the current status again', async () => {
    const [transport] = await listed();

    const response = await update(adminToken, transport.id, { status: transport.status });

    expect(response.status).toBe(HttpStatus.OK);
    expect(response.body).toStrictEqual(transport);
  });

  it.each([
    { name: 'a valid body', body: { status: TransportStatus.Finish } },
    { name: 'an invalid body', body: { status: 'done', driver_name: 'Mallory' } },
  ])(
    "refuses a viewer with the contract's 403, even with an invalid body: $name",
    async ({ body }) => {
      const [transport] = await listed();

      const response = await update(viewerToken, transport.id, body);

      expect(response.status).toBe(HttpStatus.FORBIDDEN);
      expect(response.text).toBe(
        JSON.stringify({
          error: ERROR_MESSAGES.forbidden(rolesGranting(Permission.TransportsUpdateStatus)),
        }),
      );
    },
  );

  it('refuses the status update to a demoted admin at the next request, same token', async () => {
    const admin = await signInNewUser(app, Role.admin);
    const [transport] = await listed();
    const unchanged = { status: transport.status };
    await update(admin.token, transport.id, unchanged).expect(HttpStatus.OK);
    await prisma.user.update({ where: { id: admin.id }, data: { role: Role.viewer } });

    const response = await update(admin.token, transport.id, unchanged);

    expect(response.status).toBe(HttpStatus.FORBIDDEN);
    expect(response.text).toBe(
      JSON.stringify({
        error: ERROR_MESSAGES.forbidden(rolesGranting(Permission.TransportsUpdateStatus)),
      }),
    );
  });

  it("answers an unknown id with 404 and the contract's message", async () => {
    const response = await update(adminToken, UNKNOWN_TRANSPORT_ID, {
      status: TransportStatus.Finish,
    });

    expect(response.status).toBe(HttpStatus.NOT_FOUND);
    expect(response.text).toBe(JSON.stringify({ error: ERROR_MESSAGES.transportNotFound }));
  });

  it.each([
    { name: 'an invalid status', body: { status: 'finish' } },
    { name: 'a missing status', body: {} },
    { name: 'an extra field', body: { status: TransportStatus.Finish, driver_name: 'Mallory' } },
  ])(
    'answers an invalid status, a missing status or an extra field with 400: $name',
    async ({ body }) => {
      const [transport] = await listed();

      const response = await update(adminToken, transport.id, body);

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect(response.body).toEqual({ error: ANY_STRING });
    },
  );
});

// The API's order: the field's, then the id's for equal values, in the requested direction.
function inOrder(sort: keyof TransportJson, order: Prisma.SortOrder) {
  const direction = order === Prisma.SortOrder.asc ? 1 : -1;
  return (a: TransportJson, b: TransportJson) =>
    direction * (FIELD_ORDER[sort](a[sort], b[sort]) || FIELD_ORDER.id(a.id, b.id));
}

// The search's rule read in TypeScript, so each search's answer is checked against the dataset.
function matches(q: string) {
  const keys = searchKeys(q);
  return (transport: TransportJson) =>
    keys.every((key) => SEARCHED_FIELDS.some((field) => fold(transport[field]).includes(key)));
}

// search_key drops the spaces inside a field too, so its words run together.
function fold(text: string): string {
  return searchKeys(text).join('');
}

function nextLink(response: Response): string | undefined {
  const header = response.get(LINK_HEADER);
  if (header === undefined) {
    return undefined;
  }
  return NEXT_LINK.exec(header)?.[1] ?? expect.unreachable(`Not a next link: ${header}`);
}

function cursorOf(response: Response): string {
  const [, query] = (nextLink(response) ?? expect.unreachable('No next link')).split('?');
  return new URLSearchParams(query).get('cursor') ?? expect.unreachable('No cursor in the link');
}
