# Mini OTOQI: implementation design

v5, 2026-12-14. Written with Claude Code before any code, through several review rounds, and kept
in the repository with the implementation plan (`docs/superpowers/plans/`) to show how the app was
designed. The README carries what a user of the repository needs.

## 1. Intent

A mini demo project: OTOQI's transport list behind an authenticated API, deployed, secure, tested
and documented, small enough to walk through and defend line by line. The bar is production-grade
and staff level without over-engineering: every piece is the smallest thing that is right, every
rare case is named in §15 instead of built, and every choice can be explained with its reason, the
alternative it beat and its cost (§13).

**Goals**
- The brief's contract (methods, payloads, status codes, error bodies, JWT claims, the 403 message
  with its em dash), served under `/api/v1`: a prefix chosen for versioning. The API URL to submit
  is therefore `https://…/api/v1`.
- Secure by default: a route is `@Public()` or declares the permission it needs, nothing else
  passes; a stolen token can be revoked; no long-lived credential is readable by JavaScript.
- `docker compose up --build` runs the whole stack with the two test accounts.
- Delivered in small blocks, each reviewable and green on its own (§11).

**Non-goals**: signup, password reset, i18n, push updates, dark mode, an admin UI; and everything
in §15.

**Anti-goals** (failure even if it works): a mechanism for a case this demo will not meet; a class,
file, folder or package with one speculative consumer; a wrapper that only forwards; a dependency for
what the platform does; a secret in the repository or the bundle; a test that tests a mock or the
framework; a comment that restates the code; any link to another project.

## 2. Engineering rules

These hold for every block and are what a review checks first.

**Simplicity (ponytail)**
- Before writing code: does it need to exist? Then stdlib, then the platform, then a dependency
  already installed, then the minimum code.
- A rare or advanced case is described in §15 (what, why not now, what we would do), not built,
  unless leaving it out is a real vulnerability or breaks the brief.
- No interface with one implementation, no factory for one product, no `utils/` grab bag, no config
  for a value that never changes, no scaffolding for later. Deletion beats addition.

**Structure**
- The tree says what the app does: Nest modules with `dto/`, `guards/`, `decorators/`; React
  `app/`, `features/`, `shared/`; one folder per kind of thing the app has, none empty.
- Dependencies point one way: features → shared (web), feature modules → common and database (API);
  `authorization` never imports `auth`. The seed is an entry, like `main.ts`: it reads the modules
  (the argon2 options) and the database's connection URL, and nothing in `src/` reads it. The one
  allowed edge between web features: transports uses auth's `authorizedFetch` and `useCan`.
- Two concerns that change for different reasons live apart (authentication and authorization,
  credentials and sessions, the HTTP client and auth).
- One job per file, so files stay small. A type or an interface lives in its own file, in its
  module's or feature's `types/` folder (a DTO stays in `dto/`), never inside a service, controller,
  guard, hook or component. A constant read by more than one file, tests included, lives in its
  owner's `*.constants.ts` (the app-wide ones in `app.constants.ts`, the time units in
  `common/constants/time.constants.ts`); a constant only its own file reads stays at that file's top;
  a decorator's metadata key stays beside its decorator, Nest's idiom. User-facing copy lives in a
  `*.copy.ts` beside the component or feature that shows it.

**Clean code**
- Names carry the meaning; enums for closed sets; small functions doing one thing; early returns;
  no flag arguments.
- No magic string, no magic number: a value that carries meaning (HTTP statuses through
  `HttpStatus`, durations, limits, cookie, header and environment names, metadata keys, the
  contract's error messages, route paths, permissions, query keys, user-facing copy) is a named
  constant or an enum, defined once next to its owner; tests import the same constants.
- A helper exists when it gives one rule a single home that more than one place reads, or when it is
  the framework's documented idiom; otherwise the code reads inline.
- Errors handled where something can be done about them, never swallowed.
- TypeScript `strict`, no `any`, no non-null assertion without proof, no `@ts-ignore`, no disabled
  lint rule.

**React**
- Hooks unconditional and before any early return, complete effect dependencies with cleanup,
  stable keys, no component defined inside another, derived state computed, not stored.
- Server state lives in TanStack Query only. A read is a `useQuery` hook and a write a
  `useMutation` hook, each in its own file in the feature's `hooks/`, its keys from the feature's
  key factory. A component never calls an api module or `fetch` and never holds loading or error
  state by hand.
- A mutation updates or invalidates the queries it changes.
- A hook's result is destructured where it is used, and a mutation's `mutate` is renamed to the
  action it performs: `const { mutate: logIn, isPending, error } = useLogin()`, then `logIn(…)`.
- Data a parent already holds, non-null, goes down as a prop rather than being read again through
  `?.`: `RequireSession` passes the session's role to `AppShell`, which passes it to
  `AccountControls`.
- Components render. Logic that is not React (formatting, sorting, mapping an error to a message) is
  a pure function in the feature's `helpers/`, one per file, unit-tested.
- Client state stays local (`useState`); shared, it lives in the URL, as the list's filters and sort
  do, or in the session's Zustand store (D18), the one state code outside React reads too.

**Comments**: none by default; a one-line `/** … */` above a helper whose contract its name does
not tell, saying what it does and why; one line for a non-obvious why elsewhere.

**No hacks, no whack-a-mole**: a defect is fixed at its cause, once, everywhere it applies.

**Robustness**: validation at every trust boundary, fail fast on bad configuration, explicit
`select` (a new column never leaks into a response), expiries computed on one clock (the API's).

**Tests**: each block ships the tests of its happy path and of its edge cases from §14, through
public interfaces (HTTP for the API, the DOM for the web app); unit tests for pure functions only;
no snapshots, no coverage target, no test of the framework's own behaviour.

**Tooling**: ESLint with typed rules (`no-floating-promises`, `no-misused-promises`, React hooks),
Prettier, `tsc --noEmit`; all in CI.

**Git and pull requests** (the history is read as part of the work)
- Conventional Commits 1.0: `type(scope): subject`. Types `feat`, `fix`, `refactor`, `test`, `docs`,
  `build`, `ci`, `chore`; scopes `api`, `web`, `db`, `auth`, `authz`, `transports`, `infra`, `ci`,
  `deps`.
- Subject in the imperative, lowercase, no final period, about 50 characters (72 at most); a body
  only for a non-obvious why, wrapped at 72.
- One logical change per commit, every commit green, tests in the commit of the code they cover; no
  `wip` or `fix typo` commit is ever pushed.
- One branch and one pull request per block. PR title in the commit format; description in English
  with **Summary**, **Changes**, **How to test** (exact commands), **Decisions** (choices and
  deviations from this design, each with its reason), **Out of scope**.
- Merged with "Rebase and merge".

**Definition of done for a block**
1. Lint, typecheck and tests green locally, and in CI on the pull request.
2. The diff re-read line by line against these rules.
3. This design and the block's tasks re-read: the delivery matches them exactly, nothing missing,
   nothing extra; any deviation is fixed or stated in the PR's Decisions.
4. README current; nothing stray in the tree.

## 3. Stack

| Layer | Choice |
|---|---|
| Runtime | Node 24 LTS (`.nvmrc`), TypeScript strict, npm |
| API | NestJS 12 (ES modules, Express 5), `@nestjs/config`, `class-validator`, `@nestjs/jwt`, `@nestjs/throttler`, `@nestjs/swagger`, `helmet`, `cookie-parser`, `argon2` |
| Data | PostgreSQL 17, Prisma (schema, migrations, client) |
| Web | React 19 + Vite SPA, TanStack Query, Zustand (the session), CSS Modules on OTOQI's colour tokens, Fontsource (DM Sans), Phosphor icons, React Aria Components (the filters' combobox) |
| Tests | Vitest everywhere. API: supertest, Testcontainers. Web: Testing Library, MSW. Flows: Playwright (Chromium) on the compose stack |
| Local | Docker Compose: Postgres, release job, API, web |
| Deploy | Cloud Run service + Cloud Run job, Cloud SQL, Secret Manager, Artifact Registry, Terraform; Netlify |
| CI/CD | GitHub Actions, one workflow, deploy gated on checks, Workload Identity Federation, actions pinned to commit SHAs |

Versions pinned to the latest stable at scaffold time. That made the API NestJS 12, which ships as
ES modules only: the API is an ES module, and its tests run on Vitest like the web app's, one test
runner for the whole repository. TypeScript stays on the newest line `typescript-eslint` supports.
Prisma 7's specifics (driver adapter, `prisma.config.ts`, the generated client's output as ES
modules, `openssl` on the slim image) are checked in block 2's tasks.

## 4. Repository

```
otoqi-test/
├── api/
├── web/
├── infra/
├── .github/workflows/ci.yml
├── docker-compose.yml
├── netlify.toml
├── .nvmrc  .editorconfig  .prettierrc  .gitignore
└── README.md
```

- Origin `https://github.com/pompierninja/otoqi-test.git`. Self-contained.
- `.gitignore`: `node_modules`, `dist`, `.env`, coverage and test reports, Terraform state and
  `.terraform`, `.DS_Store`, the generated Prisma client, and in `docs/` the brief's PDF, its CSV
  and the candidate's interview notes. The design and the plan are committed under
  `docs/superpowers/`.
- The brief's PDF is not committed (OTOQI's document); the README restates what matters. The CSV
  lives once, as the seed's data.
- Two independent apps, no npm workspace, no shared package (D1).

## 5. API

### 5.1 Tree

`common/` holds only what no feature owns; a guard lives with its concern.

```
api/
├── prisma/
│   ├── schema.prisma
│   └── migrations/                         generated SQL, reviewed and committed
├── src/
│   ├── main.ts                             create, configureApp(app), listen
│   ├── app.constants.ts                    API_PREFIX, API_VERSION, API_ROOT ('/api/v1'), APP_OPTIONS, the cache header, API_TITLE, DOCS_PATH, DOCS_JSON_PATH
│   ├── app.setup.ts                        configureApp(): API_PREFIX + versioning, JSON body only, helmet, cookie-parser, no-store, trust proxy, shutdown hooks
│   ├── openapi.ts                          setupOpenApi(): the OpenAPI document and Swagger UI at /api/docs
│   ├── app.module.ts                       config, database, throttler; APP_GUARD AuthGuard → PermissionsGuard; APP_FILTER
│   ├── config/
│   │   ├── config.constants.ts             DEFAULT_PORT, JWT_SECRET_MIN_BYTES
│   │   ├── environment-variables.ts        the env class: one decorated field per variable
│   │   └── env.validation.ts               validateEnvironment(), run by ConfigModule at boot
│   ├── common/
│   │   ├── constants/time.constants.ts     SECOND_MS, MINUTE_MS, HOUR_MS: every duration reads as one
│   │   ├── decorators/public.decorator.ts  read by both guards
│   │   ├── errors/error-messages.ts        ERROR_MESSAGES, one place; forbidden(roles) names the roles allowed
│   │   ├── errors/error.response.ts        ErrorResponse { error }: the one error body, for the OpenAPI document
│   │   ├── filters/http-exception.filter.ts
│   │   ├── pagination/                     keyset paging, no list's own (§5.5)
│   │   │   ├── pagination.constants.ts     MIN_PAGE_SIZE, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, CURSOR_ENCODING, TOTAL_COUNT_HEADER, LINK_HEADER
│   │   │   ├── page-cursor.ts              formatCursor(), parseCursor(cursor, isSortValue), isInstant(): the cursor's one format
│   │   │   ├── keyset.ts                   rowsAfter(): the rows after a position, a condition the list's where clause takes
│   │   │   ├── next-link.ts                nextLink(): the request's path and query with the next cursor, never a host
│   │   │   ├── page-headers.ts             setPageHeaders(): X-Total-Count and, when a page follows, Link
│   │   │   ├── dto/page.query.ts           PageQuery: order, limit, cursor, validated and documented once
│   │   │   └── types/                      one per file: Page, PagePosition
│   │   └── types/express-request.d.ts      request.user typed once: { id, sessionId, role }
│   ├── database/                           the connection alone
│   │   ├── database.constants.ts           DEFAULT_DATABASE_PORT, DB_POOL_SIZE
│   │   ├── database.module.ts              @Global, exports PrismaService
│   │   ├── database-url.ts                 databaseUrl(): the one place the connection URL is built
│   │   ├── prisma.service.ts
│   │   └── types/database-settings.ts      the five database variables
│   ├── seed/                               the release job's data, an entry like main.ts (§5.3)
│   │   ├── demo-users.ts                   DEMO_USERS: the brief's two accounts, read by the seed and the tests
│   │   ├── seed.ts                         parseTransportsCsv(), seedDatabase(prisma)
│   │   ├── seed.main.ts                    the release job's entry: one connection, seedDatabase, exit
│   │   └── seed-data/transports.csv
│   └── modules/
│       ├── auth/                           who you are
│       │   ├── auth.module.ts
│       │   ├── auth.constants.ts           AUTH_ROUTE, AuthPath, ARGON2_OPTIONS, PASSWORD_MAX_LENGTH, LOGIN_THROTTLE, JWT_ALGORITHM, ACCESS_TOKEN_TTL_SECONDS, SESSION_TTL_MS, the refresh secret's size, separator and encoding, REFRESH_COOKIE
│       │   ├── auth.controller.ts          login, refresh, logout; sets and clears the cookie
│       │   ├── auth.service.ts             login(), refresh(), logout(): credentials (argon2id), access token
│       │   ├── sessions.service.ts         sessions: create, rotate (compare-and-set), revoke, the live user
│       │   ├── refresh-token.ts            formatRefreshToken(), parseRefreshToken(): the cookie's one format
│       │   ├── email.ts                    normalizeEmail(): the one form of an email, for the login and its throttle
│       │   ├── guards/
│       │   │   ├── auth.guard.ts           verifies the JWT, reads its live session with its user, sets request.user
│       │   │   └── login-throttler.guard.ts  the login throttle's budget, per client address and account
│       │   ├── dto/
│       │   │   ├── login.dto.ts
│       │   │   └── token.response.ts
│       │   └── types/                      one per file: AccessTokenClaims, UnverifiedClaims, Account, RefreshToken, SessionSecret, IssuedSession
│       ├── authorization/                  what you may do; a folder, not a Nest module (nothing to provide)
│       │   ├── permission.enum.ts
│       │   ├── role-permissions.ts         ROLE_PERMISSIONS, permissionsOf(), rolesGranting()
│       │   ├── decorators/require-permission.decorator.ts
│       │   └── guards/permissions.guard.ts
│       └── transports/
│           ├── transports.module.ts
│           ├── transports.constants.ts     TRANSPORTS_ROUTE, TRANSPORT_ID_PARAM, TRANSPORT_SELECT, SORT_FIELDS, DEFAULT_SORT, ENUM_ORDERS, SEARCH_MAX_LENGTH
│           ├── transports.controller.ts    the list, its cursor and its headers; the status update
│           ├── transports.service.ts       a page and its total in one snapshot; the status update
│           ├── sort-value.ts               isSortValue(): which value a cursor may carry for each sort
│           ├── search-key.ts               searchKeys(): a search's words, each written as search_text holds the text
│           ├── dto/
│           │   ├── list-transports.query.ts  extends PageQuery: q, status, country, sort
│           │   ├── transport.response.ts
│           │   └── update-transport-status.dto.ts
│           └── types/                      one per file: TransportField, TransportFilters, TransportPageQuery
├── vitest.config.ts, vitest.config.e2e.ts  unit and e2e runs
└── test/                                   environment, Testcontainers setup, helpers (loginAs, signInNewUser, signTestToken), types/, *.e2e-spec.ts
```

Rules:
- Controllers speak HTTP: DTO in, response out, `null` → 404. Services never throw HTTP exceptions.
- `AuthService` runs the use cases and keeps hashing and signing private; `SessionsService` owns
  the session rows. They change for different reasons: the credential policy, the session policy.
- `authorization` reads `request.user.role` (typed by Prisma's `Role`) and never imports `auth`;
  `auth` imports `permissionsOf()` to put the permissions in its response.
- The dataset's field names (`vehicle_plate`, `scheduled_at`…) are the one vocabulary of the DB,
  the Prisma models, the API and the web app: no mapping layer.
- `Role`, `TransportStatus` and `Country` are declared once in `schema.prisma` and generated into
  TypeScript.

### 5.2 Data model

```prisma
enum Role            { admin viewer }
enum TransportStatus { Start inGoing Finish atRisk }
/// ISO 3166-1 alpha-2
enum Country         { FR DE IT ES }

model User {
  id            String    @id @default(uuid()) @db.Uuid
  email         String    @unique
  password_hash String
  role          Role
  sessions      Session[]
  @@map("users")
}

model Transport {
  id            String          @id
  vehicle_plate String
  from_location String
  to_location   String
  driver_name   String
  status        TransportStatus
  scheduled_at  DateTime        @db.Timestamptz
  country       Country
  /// Written by Postgres from the text fields, never by the API (D20)
  search_text   String          @default(dbgenerated("…"))
  @@map("transports")
}

model Session {
  id           String    @id @default(uuid()) @db.Uuid
  user_id      String    @db.Uuid
  user         User      @relation(fields: [user_id], references: [id], onDelete: Cascade)
  refresh_hash Bytes
  expires_at   DateTime  @db.Timestamptz
  revoked_at   DateTime? @db.Timestamptz
  @@map("sessions")
}
```

**Indexes**: each serves a query the API runs.

| Index | Serves |
|---|---|
| `users.email` unique | the login lookup |
| `sessions.id` primary key | the liveness read on every authenticated request; the refresh's compare-and-set |
| `transports.id` primary key | the status update |
| `transports (scheduled_at, id)` | the list in its default order, both ways: a page starts at its cursor, not at the table's start |
| `transports (status, scheduled_at, id)` | the same under a status filter |
| `transports (country, scheduled_at, id)` | the same under a country filter; with both filters, one index, the other filter read on its rows |
| `transports (search_text)` GIN `gin_trgm_ops` | the search, page and total: a word found anywhere in the text, which a B-tree cannot serve |

**The search column.** `search_text` is a stored generated column: Postgres writes it from the
five text fields (`id`, `vehicle_plate`, `from_location`, `to_location`, `driver_name`; never the
date, the status or the country), each through one SQL function, `search_key(text)`, joined by
spaces. `search_key` decomposes the text (`normalize(…, NFD)`), keeps letters and digits
(`[[:alnum:]]`, so accents and separators go) and lowers the case: `Carlos García` is `carlosgarcia`,
`VX-658-CS` is `vx658cs`. The API writes a search's words by the same rule, in `searchKeys()`, and
each word must appear in the column. The space between fields is a character no word can hold, so a
word never spans two fields. The migration, `pg_trgm`, the function, the column and its index, is
SQL written by hand (Prisma models no generated column); the schema declares the column with the
expression Postgres reports (`prisma db pull --print`), so `prisma migrate diff` finds no drift and
the seed never writes it. A new text field is a migration that changes the column's expression.

On a million rows, a word few rows hold (`658`, a transport's id) reads the trigram index: its page
and its total in 7 to 8 ms, against 60 to 80 ms for a sequential scan. A word most rows hold (`a`,
a driver's name on 1 row in 11) needs no index for its page, which Postgres reads in schedule order
until 51 rows match (under 1 ms); its total counts every match, 70 to 150 ms, the cost of a total
that counts (§15).

`id` closes each one because it breaks ties in the list's order. The other sort columns have no
index: a page sorted by one of them reads and sorts every matching row (§15). None on
`sessions.user_id` either (no request reads by user); it arrives with the feature that would (§15).

At the seed's 230 rows Postgres reads the table and sorts it whatever the indexes, the cheaper plan
at that size; with `enable_seqscan = off` it reads the indexes, and on a million rows it picks them
on its own: a page 200,000 rows deep under a status filter reads 52 index entries (0.15 ms), where
`OFFSET` reads 200,051 (83 ms).

### 5.3 Migrations and seed

- `prisma migrate dev` generates each migration as SQL, reviewed and committed;
  `prisma migrate deploy` applies them, never at app boot.
- `src/seed/seed.ts` loads the two demo accounts (the brief publishes their passwords; the seed
  hashes them with `ARGON2_OPTIONS`) and the 230 transports, with
  `createMany({ skipDuplicates: true })` (`INSERT … ON CONFLICT DO NOTHING`): idempotent, it never
  overwrites an admin's change.
- The CSV is ours and committed, not a trust boundary: lines split on `/\r?\n/`, empty lines
  skipped, eight fields per line and a status and a country their enums hold, or the seed stops
  and names the line (`Transports CSV line 12: unknown status 'X'`), with no cast. A repeated id
  would be skipped by `skipDuplicates`, not rejected: the e2e seed test, which checks the brief's
  count per country, catches it.
- The release job runs `prisma migrate deploy`, then `node dist/seed/seed.main.js`. Compose, the
  e2e suite and prod take the same path.
- The seed lives in `src/seed/`, apart from `src/database/`, which holds the connection alone: the
  seed reads `auth`'s argon2 options, and the database module, which every feature module reads,
  must not.

### 5.4 Authentication

Follows OWASP's Password Storage, Authentication and Session Management cheat sheets; RFC 8725
(pin the JWT algorithm); RFC 9700 (refresh token rotation with reuse detection); RFC 6749 §5.1
(`Cache-Control: no-store`); RFC 6265bis (cookie prefixes, `SameSite`).

**One session row per login**, and two credentials bound to it:

| | Access token | Refresh token |
|---|---|---|
| Form | JWT HS256, algorithm pinned: `user_id`, `role`, `sid`, `iat`, `exp` | `<sid>.<secret>`, the secret 256 random bits |
| Lifetime | 1 h (the brief) | the session's 12 h, never extended |
| Lives in | browser memory | cookie `__Secure-refresh_token`: `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth`, `Max-Age` to the session's end |
| Server side | checked against its session on every request | the secret's SHA-256 in `sessions.refresh_hash` |
| Revoked | with its session, at the next request | with its session |

**Login** `POST /api/v1/auth/login`, public
1. Throttled: 10 attempts per minute per client address and account (`@nestjs/throttler`;
   `LoginThrottlerGuard` keys the budget on `req.ip`, behind `trust proxy` 1, and on the body's
   email, normalised as the DTO normalises it, since guards run before validation), then 429 with
   `Retry-After` and `ERROR_MESSAGES.tooManyRequests` (D10).
2. DTO: email trimmed and lowercased in its `@Transform`, `IsEmail`; password non-empty, at most 256
   characters.
3. User lookup, then `argon2.verify`. Unknown email: verify against a dummy hash computed at boot
   with the same `ARGON2_OPTIONS`, so the response time does not reveal which emails exist.
4. Failure, either reason → `401 { "error": "Invalid credentials" }`.
5. Success → a session row (`refresh_hash`, `expires_at = now + 12 h`), the cookie set, body
   `{ token, role, expires_in: 3600, permissions }`.

**Refresh** `POST /api/v1/auth/refresh`, public, reads the cookie
1. A cookie that does not parse as `<sid>.<secret>` → 401.
2. One compare-and-set rotates it: `updateManyAndReturn` (one `UPDATE … RETURNING`) where `id = sid`,
   `refresh_hash = hash(secret)`, not revoked and not expired, setting the next secret's hash. One row updated → a new cookie and a new
   access token signed with the user's current role, read from the database, so the claim a client
   reads stays current.
3. No row updated → the session is revoked if it is still live. If that revocation changed a row,
   the secret was a rotated one coming back: the client or a thief holds a copy, and a warning is
   logged (session and user ids, never a secret). Either way, 401.

The session is the token family: any secret but the current one ends it, however many rotations ago
it was issued. No transaction is needed: each step is one atomic statement.

**Logout** `POST /api/v1/auth/logout`, public: without a cookie, 204 at once; otherwise the session
whose current secret matches is revoked, the cookie cleared, 204.

**Guards**, both global, registered in this order (Nest runs global guards in registration order):
1. `AuthGuard`: `@Public()` passes. Otherwise `Authorization: Bearer <jwt>` (scheme
   case-insensitive), verified with HS256 pinned, then its `sid` session read by primary key with
   its user, in one statement: the session must exist, be unrevoked and unexpired.
   `request.user = { id, sessionId, role }`, the id and the role read from that user, so a demotion
   applies at the next request. The token's `user_id` and `role` are the brief's claims and
   informative only: the guard trusts the token for its session, and the database for who and which
   role. Anything else → `401 { "error": "Unauthorized" }`. Never read from the query string or a
   cookie.
2. `PermissionsGuard`: `@Public()` passes. No identity, no `@RequirePermission()` on the route, or a
   permission `permissionsOf(role)` does not include → `403` with
   `ERROR_MESSAGES.forbidden(rolesGranting(permission))`, which names the roles the matrix allows:
   `Forbidden — admin role required` for a status update, the contract's string, em dash U+2014
   included; a route without a permission names none (`Forbidden`). A forgotten decorator fails
   closed.

Guards run before pipes, so a viewer's invalid body gets 403.

**A stolen token**: every credential belongs to a session, and revoking the session kills both. A
logout, a refresh secret replayed, or an incident (`sessions.updateMany` by `user_id`, one statement)
ends the session; the access token stops at its next request, the refresh token at its next use.

**CSRF**: the refresh token rides a first-party cookie, so cross-site requests are what to close.
`SameSite=Strict` keeps the cookie off them; the API parses JSON bodies only, which a cross-site
form cannot send, so no login into an attacker's account; there is no CORS; and a request that
carried no cookie never gets a `Set-Cookie` back (a refresh 401 sets none, a logout without a cookie
returns at once), so a cross-site POST cannot log anyone out.

**Why the cookie is first-party**: the browser calls its own origin's `/api/*`, which Netlify (prod)
and Vite (local) forward with the path unchanged. Safari blocks third-party cookies outright;
`netlify.app` is on the Public Suffix List, so even another Netlify site is cross-site. `__Secure-`
rather than `__Host-`: the latter forces `Path=/`, which would send the refresh token with every API
call. Direct clients (curl) use the Bearer header against the Cloud Run URL.

**Secrets and parameters**
- JWT secret: 32 random bytes in base64, from Secret Manager; decoded at boot, refused below 32
  bytes (RFC 7518 §3.2).
- Argon2id at OWASP's minimum parameters (19 MiB, t=2, p=1), in `ARGON2_OPTIONS`.
- Lifetimes, the throttle limit and the cookie's name and attributes are constants in
  `auth.constants.ts`.

### 5.5 Endpoints

Base path `/api/v1` (`setGlobalPrefix('api')`, URI versioning, `defaultVersion: '1'`). Every
response carries `Cache-Control: no-store`.

| Request | Access | Responses |
|---|---|---|
| `POST /auth/login` | public, throttled | 200 `{token, role, expires_in, permissions}` + cookie · 400 · 401 `Invalid credentials` · 429 |
| `POST /auth/refresh` | refresh cookie | 200 same body + rotated cookie · 401 |
| `POST /auth/logout` | refresh cookie | 204 |
| `GET /transports?q=&status=&country=&sort=&order=&limit=&cursor=` | `transports:read` | 200 `Transport[]`, one page, with `X-Total-Count` and `Link` · 400 · 401 · 403 |
| `PATCH /transports/:id` | `transports:update-status`, body exactly `{status}` | 200 `Transport` · 400 · 401 · 403 · 404 `Transport not found` |

- `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`: an unknown
  field or query parameter is a 400, never dropped silently.
- The list answers one page, keyset-paged (D12). Its parameters are all optional and combinable:
  - `q`: a search, a filter like the others (D20). Trimmed; at most `SEARCH_MAX_LENGTH` (64)
    characters and at least one letter or digit, or 400. Its words, split on spaces, must each
    appear in the transport's text fields, in any order, accents, case and separators aside:
    `garcia`, `vx658`, `muller schwabing`;
  - `status`, `country`: the brief's filters;
  - `sort`: one of the eight fields (`SORT_FIELDS`), default `scheduled_at`; `order`: `asc` or
    `desc`, default `asc`. `id` breaks ties, in the same direction. Text sorts by the database's
    `en_US.utf8` collation, an enum in its declared order (`Start`, `inGoing`, `Finish`, `atRisk`;
    `FR`, `DE`, `IT`, `ES`);
  - `limit`: an integer from 1 to `MAX_PAGE_SIZE` (100), default `DEFAULT_PAGE_SIZE` (50);
  - `cursor`: opaque, copied from the `Link` header.
- The body is the page, still the brief's array. `X-Total-Count` gives the rows matching the
  filters, the same on every page. `Link: </api/v1/transports?…&cursor=…>; rel="next"` (RFC 8288)
  comes only when another page follows: the request's own path and query with the next cursor,
  root-relative, so a `Host` header never reaches a link.
- The cursor is base64url JSON of the last row's sort value and id, and the next page starts
  strictly after that position. It is a position, not a pointer: a row that changed status, left
  the filter or was deleted moves nothing, and a cursor whose row is gone still continues. A cursor
  that does not read as a position in the requested sort (cut, forged, or made for another sort)
  answers `400 Invalid cursor`.
- The count and the page are read in one repeatable-read transaction: one snapshot, so the total
  and the page agree even when a status changes between the two reads.
- The paging itself is no list's: it lives in `common/pagination`. The cursor's format
  (`formatCursor`, `parseCursor`), the keyset condition (`rowsAfter`), the next link (`nextLink`)
  and both headers (`setPageHeaders`), the page sizes, and `PageQuery` (`order`, `limit`, `cursor`,
  validated and documented once). A list declares only what is its own: its filters and sort
  fields (`ListTransportsQuery extends PageQuery`), its enums' declared orders, which value a cursor
  may carry for each sort (`isSortValue`), its `select` and its query. A second paged list is those
  declarations and nothing more.
- `PATCH` is one `updateManyAndReturn` on the primary key with an explicit `select` (one
  `UPDATE … RETURNING`): the row it returns, or `null` when there is none, the controller's 404, with
  no error to catch. The current status again is a 200. Any
  status may follow any status: the brief defines no lifecycle. Two admins on one row: the last
  write wins.
- `scheduled_at` serialises as ISO 8601 UTC (`…T08:00:00.000Z`).
- The OpenAPI reference is public: Swagger UI at `/api/docs`, the document at `/api/docs-json`. It is
  generated from the code with explicit `@nestjs/swagger` decorators (`@ApiTags` per controller,
  `@ApiOperation` per route, typed success and error responses, `@ApiBearerAuth` or
  `@ApiCookieAuth`). An e2e test checks for drift, not for the decorators: every route the
  controllers' constants name is in it, both security schemes are declared, the list's two headers
  are documented, and Swagger UI and its scripts load under helmet's CSP.

### 5.6 Conveniences

| Convenience | Call sites |
|---|---|
| `@Public()` | the three auth routes; read by both guards |
| `@RequirePermission(permission)` (`SetMetadata`) | the transport routes; read by `PermissionsGuard` |
| `permissionsOf(role): readonly Permission[]` | the login and refresh body, `PermissionsGuard` |
| `rolesGranting(permission): Role[]` | `PermissionsGuard`'s 403 message, read from the same matrix |
| `normalizeEmail(email): string` | the login DTO and `LoginThrottlerGuard`: a budget counts the account the login reads |
| `PageQuery` | `ListTransportsQuery` extends it: `order`, `limit` and `cursor`, validated and documented once |
| `parseCursor(cursor, isSortValue)`, `setPageHeaders(response, request, page, sort)` | the list's controller: the cursor in and the two headers out, one line each |
| `rowsAfter(position, sort, order, enumOrder?)` | the list's query: the keyset condition, plugged into the `where` Prisma types |
| `searchKeys(q): string[]` | the list's query: one `contains` on `search_text` per word, in the `where` the page and the total share |
| `databaseUrl(env): string` | `PrismaService` and `prisma.config.ts` (the CLI): the URL built once, credentials encoded, a socket host as `?host=` |
| `request.user` typed by module augmentation | written by `AuthGuard`, read by `PermissionsGuard`, no casts |
| `configureApp(app)` | `main.ts` and the e2e setup: the tests run the real app |
| `REFRESH_COOKIE` (name and attributes) | set by login and refresh, cleared by logout with the same attributes |
| `loginAs(role)`, `signTestToken(payload, options?)` | every authenticated e2e case; the expired, forged, `alg: none` and HS512 cases |
| `setupOpenApi(app)` | `configureApp`: the docs the e2e tests read are the docs production serves |
| `ErrorResponse` | every documented error response: one schema for the contract's `{ error }` |

Left out on purpose: `can()` (it would wrap `permissionsOf(role).includes()` for one caller),
`@Roles()` (routes would name roles), `@CurrentUser()` (no handler reads the user), a policy engine,
`Result` types, base services or repositories over Prisma, a response envelope (it would break the
contract's bare bodies).

### 5.7 Configuration and bootstrap

- `PrismaService` runs one `SELECT 1` at boot: through a driver adapter `$connect()` opens nothing,
  so the query is what makes a wrong host or password stop the process before it listens.
- `ConfigModule.forRoot({ isGlobal: true, validate })` with a class-validator env class:
  `DATABASE_HOST` (a host name, or a socket directory such as `/cloudsql/<instance>`),
  `DATABASE_PORT` (default 5432), `DATABASE_USER`, `DATABASE_PASSWORD` (the only secret),
  `DATABASE_NAME`, `JWT_SECRET`, `PORT`; the process exits before listening if one is missing or
  weak. `JwtModule.registerAsync` reads the secret and pins HS256 and the 1 h lifetime.
- `configureApp(app)` in `app.setup.ts`, called by `main.ts` and the e2e setup: the `/api` prefix and
  URI versioning; Nest's default parsers off and `app.useBodyParser('json')` alone; `helmet()`;
  `cookie-parser`; `Cache-Control: no-store`; `trust proxy` 1 (Cloud Run's front end appends the
  client address); `enableShutdownHooks()`. `main.ts` adds `ConsoleLogger({ json: true })` and
  listens. No CORS.
- One global filter, registered as `APP_FILTER` in `AppModule`: an `HttpException` keeps its status
  with `{ error: message }` (validation messages joined); anything else is a logged
  `500 { "error": "Internal server error" }`. Nest 12's Express adapter already turns a body
  parser's 4xx into an `HttpException`, so a malformed or unsupported body keeps its 400 or 415.
- Connections: a pool of 3 per instance, at most 3 instances, so 9 per revision, 18 while two
  revisions overlap during a deploy, plus the release job: under the smallest Cloud SQL tier's
  `max_connections`, checked when the tier is created.

## 6. Web

### 6.1 Look and feel

OTOQI's own identity, read from the CSS variables of otoqi.com and matched to its home page
(2026-12-14):
- **Colours**, as tokens named after theirs: white everywhere, red `#e62319` (`--red-500`) for the
  wordmark, the primary action and emphasis, its hover `#a31912` (`--red-700`); near-black `#191919`
  (`--grey-900`) for text and the dark button; `#4c4c4c` (`--grey-700`) for secondary text, `#666`
  (`--grey-600`) for placeholders and quiet icons (their `#999` falls under 4.5:1); `#e5e5e5` (`--grey-100`) for borders and hairlines; `#fafafa`
  (`--grey-section`) for the table's header band and hovered rows; `#f6f6f6` (`--grey-50`) behind
  the login card.
- **Buttons**, pills (`--button-radius: 100px`), medium-weight labels: primary filled red with white
  text; dark filled `#191919`; outline white with a 1.5px `#191919` border (logout, retry, reset).
  Hover darkens the fill or the border, never moves the button.
- **Inputs and selects**, as their address fields: white, 1px `#e5e5e5` border, 8px radius, about
  48px tall, a leading outline icon, grey placeholder, the border turning `#191919` on focus with a
  visible focus ring.
- **Type**: their Centra No2 is licensed and served from their CDN, so it is neither hot-linked nor
  copied; DM Sans, a free geometric sans close to it, is self-hosted through Fontsource. Titles
  follow their hero: a light weight in near-black, the key word bold in red ("Welcome back",
  "Your overview", "Transports"). `tabular-nums` for ids, plates and dates.
- **Layout**: a white top bar with the red text wordmark (no OTOQI logo file) and the navigation
  (Home, Transports: the page on screen in red, underlined, so colour is not its only mark), the
  user's avatar and role and an outline "Log out" pill on the right; generous white space; the
  table on white with hairlines and pill badges; Phosphor outline icons; no ornament.
- **Status badges** are coloured because the brief asks for them: toned text on a faint tint of the
  same tone, from their palette. `atRisk` red (`#a31912` on their pink `#facdcd`), `inGoing` blue
  (`#7a94f7`), `Finish` green (`#05944f` on `#e6f4ed`), `Start` grey. A tone too light for text is
  darkened with `color-mix()` so every badge clears 4.5:1. The word is always written. For an admin
  the badge is the select itself: its closed face carries the tone of its current value.
- **Avatars** are initials, never pictures: two letters of the name (`initials`: "PM" for Pierre
  Martin), in `--grey-700` on `--grey-100` for everyone. Grey, because in this ops tool colour
  means a status, and an avatar has none. Drawn in the page: no picture service such as Gravatar
  learns who is listed, drivers have no email to hash, and the CSP serves images from our own
  origin only. The top bar's wears the role's initial, since the session holds a role, not an
  email. Small (`--avatar-size`, its letters `--text-xs`), flat, `aria-hidden`: the name is always
  written beside it.
- **Copy**: the Transport ID and the plate, the two values ops paste elsewhere, carry a copy button
  (`CopyableText`). It fades in when the value is hovered or the button focused, and stays shown
  on a touch screen; it is always laid out, so it never moves the row, and a 24px target. A
  click writes the value through the Clipboard API, turns the icon into a check (or a warning when
  the browser refuses) for a moment, and says it in a polite live region, not a status role,
  which the row keeps for its own confirmation.

Screens:
- **Login**, a portal: on `--grey-50`, one white card centred in the viewport (about 400px, a 1px
  `--grey-100` border, `--card-radius: 16px`, no shadow, a 16px gutter on a phone) holds the
  wordmark, a light "Welcome back" title with its bold red word, email
  (`autocomplete="username"`, envelope icon) and password (`autocomplete="current-password"`, lock
  icon), a full-width red pill button, the error under the form (`role="alert"`): 401 or 400 →
  "Invalid email or password."; 429 → "Too many attempts. Try again in a minute."; anything else →
  "Something went wrong. Please try again.". All copy in named constants.
- **Home**: top bar; a light "Your overview" title with its bold red word; one tile per feature, on
  the table's card (white, a hairline, `--card-radius`), as many a row as fit. The Transports tile
  links to the list, shows the total in the title's light display size and the at-risk count
  beside its badge, a row that links to the list filtered by it. While the counts load, a bar
  holds each figure's place; when they fail, an `Alert` says so and both links stay.
- **Transports**: top bar; title with the total (`X-Total-Count`); filter bar (search, status,
  country, reset); the table with the brief's columns: Transport ID, Vehicle plate, Departure, Destination
  (two columns, as in the brief's mock-up), Driver (after the driver's avatar), Status, Scheduled
  (date, time and zone in the viewer's time zone, formatted with `APP_LOCALE = 'en-GB'` so the
  zone reads `CEST`), Country (after its flag, the filter's own `CountryFlag`). Sticky header,
  columns sorted by the API, Previous and Next under the table, horizontal scroll inside the card
  on narrow screens, a 16px page gutter. Loading, error with retry, empty, and a later page its
  rows have left.

CSS: `tokens.css` (colours, radii, spacing, type scale) and `base.css` global, one CSS Module per
component, native controls styled to the tokens; `build.assetsInlineLimit: 0`, so no asset becomes a
`data:` URI the CSP would block.

### 6.2 Tree

Dependencies point `app → features → shared`; transports reaches auth only through
`authorizedFetch` and `useCan`. The app is the composition root: it holds the routes, the pages'
paths and the list of features, and passes a path down where a feature links into its own page.
Every feature has the same folders: `api/`, `hooks/`, `components/`, `helpers/` and `types/`, with
`<feature>.constants.ts` and `<feature>.copy.ts`; auth adds `session/`, the store and its plumbing. What any paged list of the API needs lives in
`shared/pagination/`, laid out the same way, so a second list reuses it instead of copying it.

```
web/
├── e2e/                                    Playwright flows
├── vite.config.ts                          /api proxy to API_PROXY_TARGET (default localhost:3000)
└── src/
    ├── main.tsx                            the one QueryClient, the browser router, their providers
    ├── app/
    │   ├── app.constants.ts                AppPath (the pages' paths), NEXT_PARAM
    │   ├── app.copy.ts                     the home page's, the navigation's and the boot failure's copy
    │   ├── routes.tsx                      the route table, read by main.tsx and the tests
    │   ├── features.ts                     FEATURES: one entry per feature, its nav link and its tile
    │   ├── App.tsx                         the root layout: the boot restore, then the routes
    │   ├── BootLoader.tsx                  the boot's wait, shown once it is felt, explained once it lasts
    │   ├── JourneyMark.tsx                 the favicon's A-to-B journey, travelled in SMIL
    │   ├── ServiceUnavailable.tsx          the boot's answer when the API cannot be reached, with Retry
    │   ├── RequireNoSession.tsx            the login page's layout: signed in, on to next or home
    │   ├── RequireSession.tsx              the signed-in pages' layout: AppShell, or the login page
    │   ├── AppShell.tsx                    top bar, navigation, the page in an Outlet
    │   ├── HomePage.tsx                    the title, one tile per feature
    │   ├── helpers/safeNextPath.ts         next, if it is a page of this app; else home
    │   └── types/                          AppShellProps, Feature, BootState, ServiceUnavailableProps
    ├── features/
    │   ├── auth/
    │   │   ├── auth.constants.ts           REFRESH_LOCK_NAME, AuthPath, the bearer header
    │   │   ├── auth.copy.ts
    │   │   ├── api/authApi.ts
    │   │   ├── session/
    │   │   │   ├── sessionStore.ts         Zustand: token, role, permissions, why there is none
    │   │   │   ├── refreshSession.ts       single flight inside navigator.locks
    │   │   │   └── authorizedFetch.ts      bearer, one refresh-and-retry on 401
    │   │   ├── hooks/
    │   │   │   ├── useLogin.ts             mutation; clears the cache, then stores the session
    │   │   │   ├── useLogout.ts            mutation; on 204, clears the session and the cache
    │   │   │   └── useCan.ts
    │   │   ├── helpers/loginFailureOf.ts   the failure a sign-in error is, by status, never by its text
    │   │   ├── types/                      Role, Permission (contract mirrors), Session, Credentials, SignOutReason, LoginFailure
    │   │   └── components/                 LoginPage, AccountControls (the avatar, the role, Log out)
    │   └── transports/
    │       ├── transports.constants.ts     APP_LOCALE, REFETCH_INTERVAL_MS, STATUS_TONE, DEFAULT_SORT, AT_RISK_FILTERS, SEARCH_MAX_LENGTH, SEARCHABLE
    │       ├── transports.copy.ts
    │       ├── api/
    │       │   ├── transportsApi.ts        list answers a Page<Transport>, through readPage; count, its total
    │       │   └── transportKeys.ts        query-key factory
    │       ├── hooks/
    │       │   ├── useTransports.ts
    │       │   ├── useTransportCounts.ts   the total and the at-risk count, two one-row queries
    │       │   ├── useTransportsSearch.ts  the search, the filters and the sort, in the URL
    │       │   └── useUpdateTransportStatus.ts
    │       ├── helpers/
    │       │   ├── formatScheduledAt.ts    its Intl instance built once
    │       │   ├── countryName.ts          its Intl instance built once
    │       │   ├── searchTerm.ts           a search as the API takes it, or none: trimmed, a letter or digit, not too long
    │       │   ├── parseListView.ts        the URL read back as filters and sort, each checked
    │       │   ├── listViewSearch.ts       filters and sort as URL parameters, defaults left out
    │       │   └── toSearchParams.ts       the defined values as parameters: the API call and the URL
    │       ├── types/                      Transport, TransportStatus, Country (contract mirrors), SortKey, Tone, TransportListView
    │       └── components/                 TransportsPage, TransportsEmptyState, FilterBar, CountryFlag, TransportTable, StatusBadge, StatusSelect, TransportsSummary
    ├── shared/
    │   ├── api/http.ts                     fetch, JSON, ApiError; knows nothing of auth
    │   ├── api/isUnauthorized.ts           whether an error is the API's 401, the one that ends a session
    │   ├── pagination/
    │   │   ├── pagination.constants.ts     PAGE_SIZE, MIN_PAGE_SIZE, CURSOR_PARAM, the Link and X-Total-Count headers
    │   │   ├── pagination.copy.ts
    │   │   ├── helpers/                    readPage (a response as a Page<T>), nextCursor, totalCount, rangeLabel
    │   │   ├── hooks/useCursorStack.ts     the pages visited in one view, as a stack of cursors
    │   │   ├── components/Pagination.tsx   the range, Previous and Next
    │   │   └── types/                      Page<T>, PageQuery, CursorStack, PaginationProps
    │   ├── helpers/initials.ts             an avatar's two letters
    │   ├── hooks/useCopyToClipboard.ts     the copy button's write and its feedback
    │   ├── hooks/useAfter.ts               whether a delay has passed since mount: a wait shown once felt
    │   ├── ui/                             Button, Field, TextField, SearchField, ComboBox, ComboBoxItem, Wordmark, Alert, Spinner, EmptyState, SkeletonRows, Avatar, CopyableText, VisuallyHidden
    │   ├── types/                          one per file: the shared components' props, ApiResponse, ErrorBody
    │   └── styles/                         tokens.css, base.css
    └── test/                               Vitest setup, MSW server, renderWithProviders() and its memory router
```

### 6.3 Session and routes

- The access token, the role and the permissions live in memory, in a Zustand store (D18) that
  components read through `useSession()` and the HTTP layer through `getSession()`; never in
  `localStorage` or `sessionStorage`; the JWT is never decoded.
- Routes (React Router in data mode, D17), their paths in `AppPath`:

  | Path | Page | Without a session | With one |
  |---|---|---|---|
  | `/login` | `LoginPage` | shown | on to `next` if it is safe, else `/home` |
  | `/home` | `HomePage` | `/login?next=…` | shown in `AppShell` |
  | `/transports` | `TransportsPage` | `/login?next=…` | shown in `AppShell` |
  | `/`, any other | | `/home` | `/home` |

  Every redirect replaces its history entry, so Back never lands on a page that sends the user on.
- Boot gate: `App` is the root layout. It runs one refresh to restore the session behind
  `BootLoader`, and only then renders the routes: a signed-in user who opens a link or reloads
  never sees the login page flash, and a first visit lands on login.
- `BootLoader` is for the cold start, when the API's first instance takes seconds to wake. Its
  thresholds are timers (`useAfter`), never CSS delays, which the reduced-motion rule would drop:
  - before 300 ms, a blank white page, so a restore that answers at once flashes nothing;
  - from 300 ms, the login page's grey canvas fades in with `JourneyMark` and the wordmark, and the
    `role="status"`, rendered empty from the start, says "Loading OTOQI…" (visually hidden);
  - from 2 s, the status reads, visibly, "Getting things ready. This can take a few seconds.", in
    room held from the start, so nothing above it moves.
- `JourneyMark` is the favicon's journey (A, a dotted trail, B, on its own 112-unit grid) travelled
  by a car that lights the trail behind it, B answering with a ripple, on one SMIL timeline so the
  parts never drift apart. Under `prefers-reduced-motion` it stays drawn and still: SMIL ignores
  the global rule that stops CSS animations, so its moving layer is hidden.
- `RequireSession`, the layout of the signed-in pages, renders `AppShell` with the session's role,
  or sends the user to `/login?next=<the path and query asked for>`. `RequireNoSession`, the login
  page's, sends a user with a session, signed in just now or already, to `next`.
- `next` is followed only when `safeNextPath` reads it as a page of this app: it starts with `/`,
  not `//` nor `/\`, and the URL constructor resolves it to our own origin (a tab or a newline the
  parser drops could otherwise make `//`). Anything else goes to `/home`: never an open redirect.
- The store says why it holds no session (`SignOutReason`): a logout lands on `/login` with no page
  to return to; a refused renewal shows the "session has ended" notice and keeps `next`, so signing
  in again returns to the page.
- Each page titles the tab (`UI_COPY.documentTitle`): "Sign in · OTOQI", "Home · OTOQI",
  "Transports · OTOQI", and "Unavailable · OTOQI" for a boot that cannot reach the API.
- A 401 on an authenticated request triggers one refresh, then one retry; a second 401 is final. The
  retry is safe for any method: the 401 comes from the guard, before the handler ran.
- Refresh is one shared promise within a tab, inside `navigator.locks.request` across tabs: React
  StrictMode, two concurrent 401s or two tabs restored together never present the same secret twice
  (which would read as a reuse and end the session).
- Only a refused refresh (401, `isUnauthorized`) clears the store, and the routes show the login
  page. A 5xx or a lost connection does not end the session: the store keeps it, and the request
  that needed the refresh fails like any other. At boot, such a failure shows `ServiceUnavailable`
  ("Service unavailable", "The service cannot be reached. Please try again in a moment.") instead
  of a login page that could not get past it either. Its Retry stays on screen while the restore
  runs again ("Retrying…", the focus on it), only once the failed one has settled. Should the API
  have rotated the secret before failing (an error after the commit, a proxy timeout), the replay
  reads as a reuse and ends the session: the login page, as before this rule, never worse.
- Logout clears the store once the API answered 204; otherwise it shows the generic error, so a
  shared machine never keeps a live cookie behind a logged-out screen.
- One `QueryClient`, created in `main.tsx` above every route. Login and logout are mutations
  (`useLogin`, `useLogout`), and both clear its cache, so the next user starts from an empty one
  however the previous session ended.
- The boot refresh is an effect, deliberately not a query: a query's retry or refetch could replay
  a rotated refresh secret, which the API reads as theft and answers by ending the session.

### 6.4 List and update

- Filters, sort and pages are the API's (§5.5); the page never sorts or slices rows itself. Two
  comboboxes set `status` and `country` (§6.5; "All" leaves the parameter out), a column header sets
  `sort` and `order` (`aria-sort` on it), and the query →
  `transportKeys.list({ q, status, country, sort, order, cursor })` → `GET /api/v1/transports?…`.
  A new search, filter or sort starts again from the first page.
- Search (D20), first in the filter bar: a `SearchField` ("Search", "ID, plate, driver or place")
  that searches as you type.
  - The field keeps what is typed and writes it to the URL once the typing pauses for
    `SEARCH_DEBOUNCE_MS` (300 ms): one request per pause, never one per key. Enter, Escape and the
    clear button write it at once.
  - The wait is an effect on the typed text and the URL's search; the write goes through
    `useEffectEvent`, so it reads the view of the moment: a filter changed during the wait is never
    overwritten by a search started on the view before.
  - What is written is `searchTerm(text)`, the API's own rule, so the URL never holds a search the
    API would refuse; text without a letter or digit is no search.
  - A search that starts (none in the URL) pushes a history entry, the ones after it replace it:
    Back leaves the search in one step, never letter by letter. A search equal to the URL's writes
    nothing.
  - The field follows the URL when it changes to a search the field does not already say (Reset,
    Back, a shared link), React's own way to adjust state when a prop changes, with no remount that
    would drop the focus; its own write leaves it alone, so a space typed between two words stays.
  - While the next page loads, the one before stays, dimmed (`keepPreviousData`). Once a search's
    page arrives, a visually hidden `role="status"`, rendered empty beforehand, says how many
    transports match, since the list changes under a screen reader's user as they type.
- The view is the URL: `/transports?status=atRisk&country=FR&sort=driver_name&order=desc` restores
  exactly that list, under the API's own names and values, so the address reads like the API call.
  `useTransportsSearch` owns it on `useSearchParams`: `parseListView` reads each value against its
  enum or the sort keys, an unknown or invalid one falling back to its default (never a 400), and
  `listViewSearch` writes the parameters in a fixed order, each default left out: the plain list
  is `/transports`. A filter or sort change pushes a history entry, so Back returns to the view
  before; Reset clears the search and the filters and keeps the sort.
- The page is not in the URL: a keyset cursor leads forward only and is no link to share.
  `useCursorStack` keeps the pages visited in memory for the view in the URL, so any other view,
  reached by a filter, the sort or Back, starts at its first page and never sends a cursor of
  another view's sort.
- Pages: Next sends the cursor of the `Link` header; Previous goes back to the cursor before it,
  which `useCursorStack` keeps, since the API links forward only. The title shows `X-Total-Count`,
  so the list call reads the response's headers as well as its body (`readPage`). The range ends
  at the rows the page holds (`rangeLabel`), and a page past the first whose rows have all left
  the filter since it was asked for (an admin changed their status) shows an empty state with
  Previous, never "51–50 of 50".
- `placeholderData: keepPreviousData` keeps the table steady between pages; `refetchInterval` of
  30 s refreshes the page on screen for ops monitoring; queries retry only on a network error or a
  5xx.
- Update: `useCan(Permission.TransportsUpdateStatus)` shows a `StatusSelect`, otherwise the badge.
  The mutation's `onSuccess` returns the `invalidateQueries` promise, so it stays pending until the
  list has refetched: no reload, the server stays the source of truth, and the cell never flashes the
  old status. While pending, the select says it is unavailable (`aria-disabled`), keeps the focus,
  ignores a change and shows the requested value; on error it falls back to the server value and
  the row says why. A changed row can leave the filtered view, as intended.
- Home: the Transports tile counts the list and its transports at risk, each the `X-Total-Count`
  of a one-row page (`limit=1`, two small queries, `useTransportCounts`), refetched with the list
  and invalidated by a status change. The at-risk count links to `/transports?status=atRisk`,
  written by `listViewSearch`. A feature brings its own figures (`Summary`) to its tile, so a new
  feature is one entry in `FEATURES`: its link in the top bar and its tile.
- The URL holds the list's view, the Zustand store the session; nothing else is global.

**Conveniences**

| Convenience | Call sites |
|---|---|
| `useSession(): Session \| null` | `RequireSession`: the shell, and the role it passes down; `RequireNoSession` |
| `useSignOutReason()` | `LoginPage`: the notice; `RequireSession`: whether the login page keeps `next` |
| `AppPath`, `NEXT_PARAM` | the route table, the layouts, the navigation, the home tiles, the tests and the flows |
| `safeNextPath(next, origin)` | `RequireNoSession` |
| `FEATURES` | `AppShell`'s navigation, `HomePage`'s tiles |
| `useLogin()`, `useLogout()` | `LoginPage`, the top bar's "Log out" |
| `useCan(permission): boolean` | the row's status cell: `StatusSelect` or `StatusBadge`, no role named |
| `transportKeys.all`, `.list(query)`, `.count(filters)` | `useTransports` reads `list`, `useTransportCounts` `count`, the mutation invalidates `all` |
| `useTransportsSearch()` → `{ filters, sort, viewKey, setFilters, setSearch, setSort }` | `TransportsPage` |
| `searchTerm(text)` | `parseListView`; the filter bar's search |
| `SearchField` | the filter bar's search |
| `parseListView(search)`, `listViewSearch(view)` | `useTransportsSearch`; the home tile's at-risk link |
| `toSearchParams(query)` | `transportsApi`, `listViewSearch` |
| `authorizedFetch<T>(path, init?)` → `{ body, headers }` | `transportsApi.list` (reads the headers), `transportsApi.updateStatus` |
| `http<T>(path, init?)` → `{ body, headers }`, `ApiError` | `authorizedFetch`, `authApi` |
| `readPage(response)`, `useCursorStack(view)`, `Pagination` | `transportsApi.list`; `TransportsPage` |
| `formatScheduledAt(iso)`, `countryName(code)` | the table cells, the country filter |
| `Avatar` (`initials`) | the driver cells, the top bar |
| `CopyableText` (`useCopyToClipboard`) | the Transport ID and plate cells |
| `STATUS_TONE` | `StatusBadge`, `StatusSelect`; a status without a tone does not compile |
| `renderWithProviders(ui \| routes, options?)` | every page test: a fresh `QueryClient` and a memory router at `url`; with a `session`, the table and select tests; the app's routes for the sign-in flows |

Left out: a `<Can>` component, a `useAuth` context over the store, a generic `useApiQuery`, route
loaders and actions (TanStack Query stays the one data layer).

### 6.5 Polish (block 9b)

Once the screens exist, one pass makes them feel finished and modern: a polished OTOQI, not a
template. It stays inside OTOQI's look (§6.1), adds one dependency (React Aria Components, for the
filters), and every change answers a moment a user lives through.

- **Feedback, one component per kind:**
  - an `Alert`, which replaces block 8's `ErrorMessage` rather than standing beside it: a Phosphor
    `WarningCircle`, `--red-700` text on a faint red tint, its message `role="alert"`. It carries
    the login error, the list's load error with its "Retry" pill, a boot that cannot reach the API
    with its own, a failed logout and a failed status change. Its `Info` tone (grey, `Info` icon)
    carries the session-ended notice;
  - a `Spinner`: a Phosphor `CircleNotch`, turning, beside the pending label of a button. The label
    says what happens ("Signing in…", "Logging out…", "Retrying…"), and a busy pill keeps its
    colour (`aria-busy`) rather than fading as a disabled one does;
  - an `EmptyState`: one icon, one plain sentence, on the table's card. Filtered, it says "No
    transports match these filters." and offers the "Reset filters" outline pill; unfiltered, "No
    transports yet.", with nothing to reset;
  - skeleton rows at the list's first load, at the table's own row height (`--row-height`), under
    the real header: no jump when data arrives. The pagination's slot is held meanwhile;
  - a `VisuallyHidden` text where an icon or a layout says it to the eye ("Loading transports…",
    the saved status).
- **Session ended:** a refused refresh after a session existed (`endSession()` in the store) shows
  the notice on the login page ("Your session has ended. Please sign in again."). A first visit and
  a logout (`clearSession()`) show none, and a sign-in error replaces it.
- **A status change:**
  - pending: the select shows the status asked for, dimmed, a spinner beside it;
  - done: a check beside the new value that fades after a moment, the row lighting up in
    `--green-50` and settling, and "TRP-001 is now At risk." in the row's polite live region
    (`role="status"`, rendered empty beforehand so it is announced);
  - failed: the reason on the row, in an `Alert`, as §6.4 says;
  - no toast stack.
- **Searchable filters.** Status and country are comboboxes (`shared/ui/ComboBox`,
  `ComboBoxItem`) built on React Aria Components, which owns the roles, the virtual focus and the
  announcements:
  - a click opens the whole list with the text selected, as a select would; typing narrows it,
    accents and case aside; the arrows and Enter choose; Escape closes and keeps the filter; Tab
    opens nothing; "All", first in each list, clears its filter;
  - emptying the field to type is not a choice, so no request leaves until an option is picked;
  - TextField's look: same height, radius, leading icon and focus; a caret button at the end; the
    popover at the field's width, softly raised, easing in;
  - a country option shows a hand-drawn SVG flag (`CountryFlag`: three bands, Spain's 1:2:1, one
    3:2 size, a hairline so a white band keeps its edge); the chosen country's flag replaces the
    globe in the field. A status option is its badge. The chosen option carries a red check;
  - nothing matching says "No match".
  - The admin's per-row status control stays a native select worn as the badge: four options need
    no search, fifty comboboxes would weigh on every page, and the platform's own picker is the
    best one on a phone.
- **Modernisation:**
  - the top bar: the wordmark in heavy, widely tracked capitals (`--tracking-wordmark`), as
    OTOQI's logotype is set; the role as a quiet label after its avatar; a compact "Log out" pill;
    a hairline below, and a soft shadow once the page scrolls under it;
  - the page header: "**Transports** 230", then "Refreshed every 30 seconds. Times are in your time
    zone." in secondary text; the filters on the same line when they fit, so more rows stay in view;
    Reset enabled only when a filter is set;
  - the table: 56px rows, a quiet header band, hover in `--grey-section`; the ID and the plate with
    a touch of tracking (`--tracking-code`), the ID in medium weight; the date in two tones inside
    a `<time>` (the date, then the time and zone in secondary); badges of one width;
  - pagination: the range, then compact Previous and Next pills with their carets;
  - the login card: the one raised surface, the title then "Transport operations" in secondary
    text, focus in the email field on arrival;
  - care in the details: DM Sans's optical-size cut (`font-optical-sizing`, so a 32px title takes
    the display cut), antialiased text, the selection in their pink, a red caret, thin grey
    scrollbars, the tab titled per screen ("Sign in · OTOQI", "Transports · OTOQI") through React's
    own `<title>`. The favicon keeps the README logo's route mark, in OTOQI red.
- **Motion and depth:** each effect answers hierarchy, feedback or orientation, and
  `prefers-reduced-motion` turns every one off:
  - transitions of 150 to 200 ms on colour, border, opacity and shadow; nothing moves the layout;
  - feedback: a pill scales slightly while pressed; the focus ring closes in on what took the
    focus; the popover eases in and fades out; skeleton bars breathe in opacity; the rows fade in
    once at the first load; the page before dims while the next one loads; a saved row lights up;
  - depth: what stays casts a soft shadow on what scrolls under it, only once the scroll begins:
    the top bar, the table's header, the sticky ID column (scroll-driven animations, where the
    browser has them; a hairline otherwise);
  - shadows are near-black at low opacity, one close layer and one wide (`--shadow-raised`,
    `--shadow-popover`), on the login card and the popover only.
- **Layout:**
  - one spacing rhythm from the tokens, and one breakpoint (`min-width: 48rem` and
    `min-height: 40rem`, in `tokens.css`): above it the shell holds the viewport and the table
    scrolls inside its card, header and pages in view; below it the page scrolls under the top bar
    and the table scrolls sideways in its card;
  - a maximum content width (`--content-max-width`, 1440px) with a 16px gutter on a phone, 32px
    above the breakpoint;
  - the top bar and the filter bar wrap cleanly at 390px;
  - the ID column sticky.
- **Accessibility:**
  - every text and badge clears 4.5:1; placeholders take their `#666` (`--grey-600`), as `#999`
    does not;
  - the whole path works with the keyboard; focus stays visible: a ring on pills and links, the
    border and a halo on fields, a ring on the option under the arrow keys;
  - focus never drops to the page: a disabled `Button` renders `aria-disabled` and ignores a
    press (a submit included), so a pill that waits or becomes unavailable on its own press (Sign
    in, Log out, Retry, Previous, Next, Reset) keeps the focus, and the status select does the
    same while it saves; both look as a disabled control did;
  - after a failed sign-in, focus moves to the first field, and both fields say `aria-invalid`
    when the credentials were refused;
  - while a page loads, the table says `aria-busy`.
- **No AI slop:** modern effects when they serve hierarchy or feedback and stay in OTOQI's
  palette. Still out:
  - off-brand gradients (purple, blue, rainbow), neon glows, glassmorphism, decorative blobs,
    emoji, illustration;
  - bouncy or long animations, an animated counter, an effect that serves no purpose;
  - a coloured side border, an extra chip or badge, filler or hype copy.
  - Every colour is a token (flags are artwork, in their national colours), every element earns
    its place, and copy is short and plain.
- **Tokens added:** `--red-50`, `--grey-600`, `--weight-regular`, `--weight-heavy`,
  `--tracking-wordmark`, `--tracking-code`, `--content-max-width`, `--page-gutter`,
  `--shell-height`, `--top-bar-height`, `--row-height`, `--header-row-height`, `--badge-width`,
  `--popover-radius`, `--compact-control-height`, `--button-height`, `--button-padding`,
  `--option-height`, `--trigger-size`, `--flag-width`, `--flag-radius`, `--flag-edge`,
  `--focus-halo-width`, `--focus-halo`, `--error-halo`, `--busy-opacity`, `--pressed-scale`, the
  shadows (`--shadow-raised`, `--shadow-popover`, `--shadow-over-block`, `--shadow-over-inline`,
  `--lift-distance`), the durations (`--duration-base`, `--duration-spin`, `--duration-pulse`,
  `--duration-highlight`, `--duration-confirm`) and `--ease-out`.
- **Weight:** React Aria adds 61 kB gzipped to the JS, which totals 156 kB (it was 93). Its locale
  plugin would save 8 kB, not worth a second dependency. The libraries (148 kB) ship in a file of
  their own, preloaded beside the app's 8 kB, so a deploy of the app leaves them cached. DM Sans's
  optical-size cut adds 26 kB of font. The CSP admits, by its hash, the one stylesheet React Aria
  injects (§9.2). Block 13's router adds 32 kB; React and React Router then ship in a file of their
  own (99 kB), the other libraries in another (81 kB), so neither passes Vite's 500 kB warning.
- **Checked by eye:**
  - screenshots at 1280px and 390px of every state, against the real API, in
    `docs/screenshots/09b/`: login idle, pending and error; session ended; list loading, filtered,
    empty and error; the combobox open and filtered; an admin's change pending, done and failed;
    the top bar raised over a scrolled page;
  - read against §6.1 and this list.

## 7. Security

| Threat | Measure |
|---|---|
| Password database leak | argon2id at OWASP parameters; only hashes stored |
| Account enumeration | same 401 body, comparable timing (dummy hash) |
| Online guessing, CPU exhaustion | 10 login attempts per minute per client address and account; a client that changes the email at every attempt is bounded by the instances alone (D10) |
| Forged or expired access token | HS256 pinned, 256-bit secret, `exp` enforced, 1 h |
| Stolen token | both credentials bound to a revocable session; a replayed refresh secret ends it |
| Demoted user | the guard reads the role from the database with the session, so a demotion applies at the next request |
| XSS | React escaping, no `dangerouslySetInnerHTML`, a `'self'`-only CSP (styles also admit, by its hash, the one stylesheet React Aria injects); the refresh token is httpOnly, so a script can use it while it runs but never carry it away |
| CSRF, login CSRF | `SameSite=Strict`, JSON-only bodies, no CORS, no `Set-Cookie` on a request that sent no cookie |
| Token responses cached | `Cache-Control: no-store` on every API response |
| A route left open | deny by default: `@Public()` or a permission |
| Privilege escalation | permission matrix enforced server side; the web app only hides controls |
| Mass assignment, injection | whitelisted DTOs, Prisma's parameterised queries |
| Information leaks | generic 500, no stack trace, no `X-Powered-By`, explicit `select` |
| Public API reference | it describes the brief's own contract and holds no secret; Swagger UI's assets are checked against helmet's CSP |
| Open redirect after sign-in | `next` is followed only when the URL constructor resolves it to a path of our own origin; anything else goes home (§6.3) |
| Clickjacking, sniffing | `frame-ancestors 'none'`, `X-Content-Type-Options`, `Referrer-Policy`; the `.app` TLD is HSTS-preloaded |
| Secret exposure | Secret Manager into Cloud Run at pinned versions, each account granted only the secrets it reads (the release job's never the JWT secret); the Terraform state bucket private and owner-only; `.env` gitignored; CI through WIF, no key file, and only `ci.yml` run by a push to `main` may take the deployer's identity |
| Database reach | dedicated Cloud SQL instance, no authorised networks, TLS only, Cloud Run's socket |
| Supply chain | lockfiles, `npm ci`, actions pinned to commit SHAs, workflow token read-only except the deploy job's `id-token` |

## 8. Tests

What runs is what gets tested; the cases are §14's.

| Level | Where | Tools |
|---|---|---|
| API unit | co-located `*.spec.ts` | Vitest, for the pure functions: the environment check, `permissionsOf`, the CSV parsing, the page cursor, the keyset condition, the next link, a sort's cursor values |
| API e2e | `api/test/` | Vitest, supertest, Testcontainers Postgres (the compose image) migrated and seeded |
| Web | `src/**/*.test.tsx` | Vitest, Testing Library, MSW |
| Flows | `web/e2e/` | Playwright (Chromium) on the compose stack |

- The e2e app is built with `configureApp`; `loginAs` sends a unique `X-Forwarded-For`, so the real
  throttle stays on and the suite never trips it; e2e files run one at a time
  (`fileParallelism: false`), sharing one seeded database; the token cases are one
  `it.each`; a test-only controller without `@RequirePermission` proves the fail-closed branch;
  expiry is tested by backdating `expires_at`; the 403 body is compared byte for byte.
- Mutating tests pick a status different from the current one and assert only their own row; a test
  that changes a user creates its own.
- Playwright runs Chromium: WebKit does not keep `Secure` cookies on `http://localhost`.

## 9. Run and deploy

### 9.1 Local

```bash
docker compose up --build        # db → release → api → web, then open http://localhost:8080
```

| Service | Role |
|---|---|
| `db` | `postgres:17-trixie` on `127.0.0.1:5434` (off the default port): Debian, whose glibc sorts text by `en_US.utf8` as Cloud SQL does, where Alpine's musl sorts bytes; healthcheck `pg_isready -h 127.0.0.1` with a `start_period` (the image's first-boot server listens on the Unix socket only) |
| `release` | API image: `prisma migrate deploy`, then the seed; starts once `db` is healthy |
| `api` | API image on 3000, starts once `release` completed successfully |
| `web` | built SPA served by `vite preview` on 8080, `API_PROXY_TARGET=http://api:3000` |

Development: `docker compose up --build release` (Postgres up and migrated, and it keeps running),
then `npm run start:dev` in `api/` and `npm run dev` in `web/`. The compose file carries a JWT
secret named as dev-only.

### 9.2 Cloud

```
push main ─► ci.yml: checks (api, web, flows, terraform validate)
                └─► deploy (needs checks): image (tag = git sha) ─► job otoqi-release (wait) ─► service otoqi-api
          ─► Netlify: typecheck, tests, build of web/

browser ─► Netlify   /         static SPA
                     /api/*  ─► Cloud Run otoqi-api ─► Cloud SQL (unix socket)
curl    ─► Cloud Run otoqi-api (Bearer)
```

Terraform, one root module split by concern (`backend.tf`, `versions.tf`, `variables.tf`,
`apis.tf`, `database.tf`, `secrets.tf`, `iam.tf`, `registry.tf`, `run.tf`, `wif.tf`, `outputs.tf`),
in the project's own GCP
project created once by hand, state in a private, versioned, owner-only bucket (it holds the
generated passwords, so it is treated as a secret store):
- Cloud SQL PostgreSQL 17, `edition = "ENTERPRISE"` on its smallest shared-core tier,
  `ssl_mode = ENCRYPTED_ONLY`, public IP without authorised networks (only the connector reaches
  it); database `otoqi` and one role, its password a `random_password`. The data is the seed, so no
  backups and no deletion protection (§15).
- Secrets `otoqi-jwt-secret` and `otoqi-database-password`, mounted in Cloud Run at pinned version
  numbers; the other database variables are plain: `DATABASE_HOST=/cloudsql/<connection name>`,
  `DATABASE_USER`, `DATABASE_NAME`.
- Runtime service account, the API's: `cloudsql.client`, and `secretAccessor` on those two secrets
  only. Release service account, the job's: `cloudsql.client`, and `secretAccessor` on the database
  password only, so the migrations and the seed never run with the JWT secret within reach.
- Artifact Registry repository.
- Cloud Run service `otoqi-api`: public, min 0 / max 3, 512 MiB, `cpu_idle`, `startup_cpu_boost`,
  Cloud SQL volume. Cloud Run job `otoqi-release`: same image and socket, its own account. Both start
  on a public placeholder image and ignore image changes: CI owns the image.
- Workload Identity pool and provider restricted to the repository's and owner's immutable ids, to
  `refs/heads/main`, to the deploy workflow itself (`workflow_ref`, `ci.yml` at `main`) and to a
  `push` event, so no other workflow or trigger on `main` mints deploy credentials; a deployer
  account with `run.developer`, `artifactregistry.writer`, and `iam.serviceAccountUser` on the
  runtime and release accounts, since a rollout acts as the account the service or the job runs as.

The workflow: `permissions: contents: read` at the top, `id-token: write` on the deploy job only;
the deploy job in a `concurrency` group without cancellation, so stacked pull requests merged one
after another deploy in order (an older migration never lands after a newer one).

Docker: multi-stage on a pinned `node:24-slim` version tag, `npm ci`, `prisma generate`, build,
prune dev dependencies, run as `node`, exec-form `CMD ["node", "dist/main.js"]` so SIGTERM reaches
Node, built for `linux/amd64`.

Netlify (`netlify.toml`): `base = "web"`, `NODE_VERSION = 24`, build command
`npm run typecheck && npm test && npm run build`, deploy previews off, the proxy `/api/*` →
`https://<cloud-run-url>/api/:splat` (a public URL written as is: Netlify does not expand variables
in redirects), security headers and the CSP (`default-src 'self'; style-src 'self'
'sha256-…'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`).
The one hash (block 9b) admits React Aria's single injected stylesheet, a `touch-action` rule for
pressable elements, by its exact content; a React Aria update that changes that text needs the new
hash, which the browser's console names. Checked once on the deployed site with both accounts.

Demo day: `min_instances = 1`, back to 0 after. Teardown: `terraform destroy`.

## 10. Documentation

`README.md` is read in a few minutes, so it draws rather than tells: what it is, the API base
URL `https://…/api/v1` and the web URL, the two test accounts (a browser profile holds one
signed-in user, so a private window for the second), the app in a few lines, the diagrams
(architecture, a request, authentication, paging, the data model) each with two sentences and a
link to the full story, the stack, the quick start (Docker, `docker compose up --build`, Chrome or
Firefox locally), an index of the pages below, and how AI was used: what was delegated, reviewed,
decided by hand.

The details live in `docs/`, one page per question a reader brings, each linked from the README,
with exact commands to copy:
1. `api.md`: the endpoint table, the list's parameters and headers, the search, the permission
   matrix, the error body, a `curl` per endpoint (login, list with filters, search, admin update,
   refresh with a cookie jar), and the link to the OpenAPI reference (`/api/docs`).
2. `how-it-works.md`: a request, authentication, paging, the search and the data model, in full.
3. `development.md`: `nvm use`, `cp api/.env.example api/.env`, `docker compose up --build release`,
   `npm ci && npm run start:dev` in `api/`, `npm ci && npm run dev` in `web/`; changing the schema;
   one command per test level; CI.
4. `deployment.md`: first time (GCP project, state bucket, `terraform apply`, Netlify link), every
   push to `main`, rollback (`gcloud run services update-traffic`), teardown.
5. `project-structure.md`: the trees and their intent.
6. `roadmap.md`: the blocks and their pull requests.

The decisions (§13) and what is out of scope (§15) stay in this design, linked from the README.

```dotenv
# api/.env.example
DATABASE_HOST=127.0.0.1
DATABASE_PORT=5434
DATABASE_USER=otoqi
DATABASE_PASSWORD=otoqi
DATABASE_NAME=otoqi
JWT_SECRET=replace-with-32-random-bytes-in-base64
PORT=3000
```

`infra/terraform.tfvars.example` holds the project, region and GitHub repository.

## 11. Delivery blocks

- Block 0 is the one commit pushed straight to `main`: the empty repository needs a base for pull
  requests. Every later block is a branch (`feat/<nn>-<name>`) and a pull request.
- Each block is implemented by a fresh agent that receives this design, the rules of §2 and its
  block's tasks from the plan; it works test-first, commits per §2, and runs the definition of done
  before pushing and opening the pull request.
- The controller checks the pull request (CI green, nothing outside the block) before handing it
  over. The candidate reviews and merges with "Rebase and merge"; requested changes go back to an
  agent on the same branch. A block that depends on an unmerged one is stacked on its branch and
  rebased on `main` after the merge.
- CI starts in block 1; every block adds its own checks to `ci.yml`.

| # | Block | Delivers |
|---|---|---|
| 0 | Repository | `git init`, origin, ignore files, `.nvmrc`, `.editorconfig`, `.prettierrc`, README skeleton; pushed to `main` |
| 1 | API skeleton | Nest scaffold, `configureApp`, config validation, `ERROR_MESSAGES`, error filter, Dockerfile, `ci.yml` (lint, typecheck, tests) |
| 2 | Database | Prisma schema, first migration, `DatabaseModule`, compose `db` + `release` |
| 3 | Seed | users and transports seed, CSV checks, idempotence, tests |
| 4 | Authorization | `Permission`, the matrix, `@Public`, `@RequirePermission`, `PermissionsGuard`, tests |
| 5 | Authentication | login (argon2id, throttle), sessions (rotation, reuse, revocation), `AuthGuard`, refresh, logout, cookie, tests |
| 5b | API reference | `@nestjs/swagger`, `setupOpenApi`, `ErrorResponse`, the auth routes documented, the document's e2e test |
| 6 | Transports API | list with filters, status update, the contract e2e suite |
| 6b | Pagination | keyset cursor, server-side sort, `X-Total-Count` and `Link`, the list's indexes, Postgres on Debian |
| 7 | Web skeleton | Vite, tokens, fonts, `shared/ui`, `shared/api`, Vitest + MSW, proxy, web checks in CI |
| 8 | Web auth | session store, refresh, `authorizedFetch`, `useCan`, boot restore, login page, tests |
| 9 | Web transports | page, filters, sort and pages from the API, badges, permission-gated select and mutation, tests |
| 9b | Polish | `Alert`, `Spinner`, `EmptyState`, skeleton rows, the session-ended notice, the row's confirmation, the searchable filters, the modernisation, motion, responsive and accessibility pass, screenshots (§6.5) |
| 10 | Full stack locally | compose `api` + `web`, Playwright flows in CI |
| 11 | Infrastructure | Terraform, `terraform fmt` and `validate` in CI, `netlify.toml` |
| 12 | Delivery | the gated `deploy` job, first deploy checked with both accounts, README completed (AI usage) |
| 13 | Routes | React Router, the session's layouts and `next`, the home page and its counts, the list's view in the URL, the flows on the routes (D17) |
| 14 | Search | the search column and its index, `q` on the list, the search field as you type (D20) |

## 12. Decisions taken

Deploy from GitHub Actions on push to `main`, gated on the checks; one pull request per block,
merged with "Rebase and merge"; a session lasts 12 h from login; access tokens bound to their
session; free status transitions; English for code, docs, commits and UI; nothing shared with
another project. The repository is private while it is built; at submission it is made public or
the reviewers are invited.

## 13. Decisions explained

Each: what, why, what it beat, what it costs.

**D1. Two independent apps, contract types mirrored in the web app.** They deploy separately and
HTTP is their contract; the mirror is about 20 lines. Beat: an npm workspace with a shared package,
which couples Docker contexts, Netlify and both apps' builds for those lines; the same
reasoning rules out a shared auth package (another backend would verify tokens, never log users
in). Cost: the mirror can drift; the Playwright flows catch it.

**D2. A modular monolith on Nest's conventions.** Feature modules under `modules/`, cross-cutting
pieces in `common/`, the database in its own module: the tree reads as the app's intent, and a new
feature, guard or permission has an obvious home. Beat: a flat `src/`; hexagonal ports, DDD layers
or CQRS (files that only forward at this size); microservices.

**D3. PostgreSQL on its own Cloud SQL instance.** Durable, shared by every API instance, managed
backups. Beat: SQLite or JSON in the container (Cloud Run disks are per instance and ephemeral: an
update would vanish or differ between instances). Cost: billed while it exists, hence the teardown.

**D4. Prisma.** One readable schema is the source of the tables, the enums and the TypeScript types;
migrations are generated as SQL to review; the client is fully typed; Nest documents it. Beat:
TypeORM (loosely typed queries, the `synchronize` foot-gun, entity-diff migrations to babysit);
Kysely and Drizzle (lighter, but not tools you have used, and the demo requires owning every line).
Cost: a `prisma generate` step.

**D5. An idempotent seed in the release job.** One command, one path for compose, tests and prod;
`ON CONFLICT DO NOTHING` never overwrites an admin's change. Beat: data inside a SQL migration (a
second copy of the CSV); an upserting seed (reverts admin changes). Cost: if a delete endpoint ever
exists, the seed would resurrect deleted rows and must become run-once.

**D6. argon2id for passwords.** A password has little entropy, so its hash must be slow and
memory-hard. Argon2 won the Password Hashing Competition, is specified by RFC 9106, and argon2id is
OWASP's first choice. Beat: scrypt (built into Node, but we would hand-roll the storage format on a
security path; `argon2` stores algorithm, parameters and salt in a standard PHC string and verifies
in constant time); bcrypt (not memory-hard, and it ignores everything past 72 bytes); PBKDF2 (for
FIPS contexts); a plain SHA-256 (billions of guesses per second on a GPU). The refresh secret is
hashed with SHA-256 on purpose: 256 random bits leave nothing to guess.

**D7. A JWT access token bound to a revocable session.** The brief fixes the JWT, its claims and its
lifetime; HS256 with one secret suits one service that signs and verifies. The `sid` claim ties the
token to its session, and one statement per request reads that session by primary key with its
user, so a logout, a replayed refresh secret or an incident revocation stops a stolen token at its
next request instead of an hour later, and a demotion takes effect there too. The token says which
session it belongs to; its `user_id` and `role` claims are the brief's and informative (the web app
reads the role from the login body). The guard's live read is authoritative: the session says
whether the token still counts, its user who you are and which role you hold now. Beat: a purely
stateless token (a stolen copy lives up to an hour, a demoted admin keeps the role as long);
a deny-list in Redis (a second datastore duplicating what the session row holds); RS256 or EdDSA
(worth it once other services verify, through a JWKS endpoint). Cost: one statement per request,
two primary-key lookups, on a database every endpoint already queries; at scale, a cache of revoked
sessions and roles in front of it.

**D8. The session is the refresh token's family.** The cookie is `<sid>.<secret>` (the
selector/validator pattern), the session row holds the current secret's hash, and every refresh
rotates it with one compare-and-set: any other secret, however old, revokes the session (RFC 9700's
reuse detection, without a row per token). The httpOnly cookie keeps it out of JavaScript. Beat: a
table of every issued token (the same detection, more rows and joins); a JWT refresh token (not
revocable without a table anyway); the token in `localStorage` (one XSS steals a 12 h credential).
Cost: a rotation response lost in transit (a reload in the few milliseconds after the commit)
ends the session, which fails safe to the login page (§15).

**D9. Authentication and authorization apart; roles in data, permissions in a code matrix.**
Authentication establishes who you are and changes with the credential mechanism; authorization
decides what you may do and changes with the business. Routes and the web app check permissions,
never role names: a new right is one line of the matrix; a new role is a migration (a value of the
Postgres enum), its line in the matrix, and the web app's mirrored `Role` and its label. The role
the guard authorizes is the user's in the database, read with the session on every request; the
token's `role` claim is informative (D7). Beat: role names checked in routes and UI (every new role
edits every check); `roles`, `permissions` and `role_permissions` tables (only for rights edited at
runtime); authorizing on the token's claim (a demotion would wait for the next refresh, up to an
hour). Cost: changing the matrix needs a deploy.

**D10. Login throttle: 10 per minute per client address and account.** `@nestjs/throttler`,
keyed by a small subclass of its guard (`LoginThrottlerGuard`) on the client address and the email,
normalised as the login reads it. Behind Netlify, `req.ip` is the edge's address, not the user's:
keyed on the address alone, ten wrong passwords from anyone locked every browser user out. With the
account in the key, a client spends only the budgets of the accounts it tries, and a direct client
(curl to Cloud Run) keeps a budget of its own. Beat: the address alone (the shared lockout above);
the email alone (any direct client could lock an account out for everyone); per-account counters in
a shared store (consistent across instances, but infrastructure a demo does not need). Cost, the
residual risk: through Netlify the address is still the edge's, so anyone can keep one account
locked out of the web app, a minute at a time, for every user behind the same Netlify address; and
the throttle no longer bounds argon2id's CPU per client, since a client that changes the email at
every attempt starts a new budget each time, so only the three instances bound it. Counters live
per instance (§15).

**D11. `/api/v1` through Nest versioning.** One path from browser to container; a breaking change
gets `v2` beside `v1`. Cost: the submitted API URL includes the prefix.

**D12. Keyset pagination and server-side sort, the body still the brief's array.** A list call costs
what its page costs, whatever the table holds. `GET /transports` answers one page in the requested
`sort` and `order`; `X-Total-Count` gives the filtered total and an RFC 8288 `Link` the next page,
so the body stays the array the brief specifies. The cursor is the last row's position, its sort
value and its id: the next page starts strictly after it, read from an index on `(scheduled_at, id)`
and on each filter with it, so a deep page costs what the first does, and a status changed by a
colleague never shifts the pages after it. Beat: `OFFSET` (reads and drops every row before the
page, and a row that leaves the filter shifts every later page by one, so a row is skipped or shown
twice); Prisma's own `cursor` (it re-reads its row, so a row that left the filter costs the next
page a row and a deleted one ends the list, and its `OR` condition makes Postgres 17 walk the index
from its start as `OFFSET` does: 52 ms for a page 200,000 rows deep, against 0.15 ms); a
`{ data, total, next }` envelope (it breaks the brief's array); the whole array (fine at 230 rows,
not as the history grows). Cost: no jump to page N, so the web app pages with Previous and Next; a
client that ignores the headers sees the first 50 rows only; the exact total counts every matching
row, and a sort on a column without an index reads every matching row (§15).

**D13. React SPA with Vite, feature folders, TanStack Query, CSS Modules.** Two screens; server state
is the only hard state, and TanStack Query handles its caching, races and refetches. Beat: Next.js (a
server for a static app), a router for two screens (until a dashboard and shareable links called for
one, D17), Redux, Tailwind, a UI kit. The session's store is D18.

**D14. Tests on what runs.** Testcontainers Postgres and HTTP for the API, MSW at the network
boundary for the web app, Playwright for the flows. Beat: a mocked ORM or execution context (tests
the mock), snapshots, coverage targets.

**D15. Cloud Run with a release job, Terraform, Netlify, one gated workflow with WIF.** Scale to
zero, the image as the unit of deploy, migrations before traffic, infrastructure reviewable and
destroyable, no long-lived key. Netlify builds the web app on its own, gated by its own typecheck
and tests, so no Netlify token sits in GitHub. Beat: migrations at boot, deploys from a laptop, a
service-account key in GitHub secrets. Cost: a cold start, hence `min_instances = 1` on demo day.

**D16. A public OpenAPI reference generated from the code.** Swagger UI lets a reviewer try every
endpoint, and the document is built from the controllers and DTOs, so it cannot drift: an e2e test
fails when a route or a security scheme is missing. Explicit decorators, not the Swagger CLI plugin:
the plugin rewrites the code through TypeScript's compiler, which Vitest does not run, so tests and
build would see two documents. Beat: a hand-written `openapi.yaml` (drifts from the code); only the
README table (not interactive). Cost: decorators on every controller and DTO.

**D17. Routes with React Router, the list's view in the URL.** It reverses D13's "no router": two
screens chosen by the session needed none, but a home dashboard and links ops can share (a filtered
list sent to a colleague, a reload that keeps the view, Back after a filter) do. React Router in
data mode (`createBrowserRouter`, `RouterProvider`), version 8, the latest stable, whose data-mode
API is v7's; no loaders or actions, so TanStack Query stays the one data layer, and the session's
gates are two layout routes. Its layout routes, `NavLink` and `useSearchParams` are all this needs.
Beat: TanStack Router (typed, validated search parameters, and a natural pair for TanStack Query,
but a second routing model and a typed route tree for three pages, where one pure `parseListView`
checks the list's four parameters); a hand-written history listener (Back, replace, links and the
active link are what a router already gets right). The page cursor stays out of the URL: a keyset
cursor leads forward only and encodes a row's position, not a page a colleague could open, so a
link is a view (filters and sort) and any new view starts at its first page. The login's `next` is
followed only when it resolves to a page of our origin (§6.3): a crafted link never sends a user to
another site after sign-in. Cost: 32 kB gzipped of JavaScript; the fallback to `index.html` every
host must serve (Netlify's redirect, Vite's preview); and the list's parameters become a public
format, since renaming one breaks the links already shared.

**D18. The session in a Zustand store.** The session is the one client state read outside React:
`authorizedFetch` and `refreshSession` read and write it, while the route guards, the login page and
the table subscribe to it. Zustand is that pattern, a store outside React with a hook, a few hundred
bytes gzipped, which a React developer reads at a glance. It replaces a hand-written store on `useSyncExternalStore`, the API
Zustand itself is built on: the same behaviour, with no subscription plumbing to write or explain.
The store holds state only; `setSession`, `clearSession` and `endSession` are plain functions that
call `setState`, so the HTTP layer and the components keep one small API (`getSession()`,
`useSession()`, `useSignOutReason()`). Beat: a React Context (code outside React cannot read it, so
the token would need a second copy); Redux Toolkit (a framework for one value); TanStack Query (its
retries and refetches could replay a refresh secret). Cost: one dependency where the platform
already had the primitive, the one exception to §1's anti-goal, taken for readability.

**D19. Postgres enums for the closed lists.** Status, country and role are Postgres enums: the
database refuses any other value, and one declaration in `schema.prisma` gives the column type and
the TypeScript enum that the DTOs (`@IsEnum`), the service and the seed read. The brief fixes the
values, and none is expected to change soon. Beat: a text column with a `CHECK` constraint (as
strict, easier to change, but Prisma does not model it: the migration is hand-written and the list
is written again in TypeScript, two lists to keep in step); a reference table such as `countries`
(the right shape once a value carries data, but a table, a join and a route for four fixed codes).
Cost: an enum sorts in its declared order (`Start`, `inGoing`, `Finish`, `atRisk`; `FR`, `DE`, `IT`,
`ES`) and Prisma compares it by equality only, so a keyset bound on it is a list of the values that
follow (`ENUM_ORDERS`, D12); adding a value is a migration (`ALTER TYPE … ADD VALUE`, instant, no
table rewrite) and a release; removing or renaming one means recreating the type. A new country
every few months stays a small pull request. Countries become a reference table when ops must open
a market without a release or a country carries data of its own (§15); statuses and roles stay
enums, since a new one needs code anyway (its badge, its line in the permission matrix).

**D20. Search: one `q`, a filter over a column Postgres writes, searched as you type.** Ops look for
one transport with what they have in hand: an ID pasted from a message, part of a plate read on a
car, a driver's or a place's name. One box and one parameter take any of them, and the search is a
filter: it combines with the others, the sort and the cursor, and the total, the `Link`, the URL,
Reset and the empty state work unchanged. Accents and separators make the difference between a
search that finds and one that does not (`garcia` for `García`, `vx658` for `VX-658-CS`), and
Prisma can call no SQL function in a `where`, so Postgres writes the text once as the search reads
it, in a generated column, and the API writes the words by the same rule: one trigram index serves
every word, anywhere in the text. The web app searches once the typing pauses, which spares the
API a request per key and the browser a history write per key (browsers throttle fast history
writes). Beat: two parameters, `id=` and `vehicle_plate=` (two boxes for one value in hand, and a
third for the driver); `ILIKE` on each field (Prisma's `contains` leaves `%` and `_` live, checked
on Prisma 7.10: `q=_` answered all 230 rows; and no accents or separators aside); `unaccent` (not
immutable, so no generated column or index without a wrapper function of our own); Postgres
full-text search (it reads words and stems them, so `658` never finds `VX-658-CS`); a column the
API writes (every future write path must remember it; Postgres cannot forget); a search endpoint
ranked by relevance (a second list with its own paging, its order fighting the keyset's); a search
on Enter only (simpler, but the list then lags what the box says until Enter). Cost: SQL written by
hand in the migration and the column's expression copied into the schema; the rule lives twice,
in SQL and in TypeScript, held equal by the e2e tests; a new text field changes the column's
expression; matching folds what Unicode decomposes, so `ß` is not `ss` and a typo finds nothing
(§15).

## 14. Edge cases

The only list; each one is tested.

- **Login**: wrong password and unknown email give the same 401; a padded, mixed-case email logs in;
  a malformed or non-JSON body gives 400 (so a cross-site form cannot log anyone in); the 11th
  attempt in a minute on one account from one address gives 429 with `Retry-After`, every spelling
  of the email counting against its account, while the other accounts of that address still log
  in.
- **Access**: no token, wrong scheme, expired, forged, `alg: none`, HS512 → 401; a viewer's `PATCH`
  → 403, even with an invalid body; a route without a permission → 403.
- **Session**: a reload keeps the session; a refresh rotates the cookie; a stale refresh secret
  revokes the session and its access token; logout ends both; past 12 h → 401; a demotion applies at
  the next request, with the same token, and the next refreshed token carries the new role; a role a
  token claims authorizes nothing.
- **List**: each filter and both combined; an invalid value (`?status=atrisk`) or an unknown
  parameter → 400; no match → `200 []`, a zero total and no `Link`.
- **Pages**: following the `Link` headers walks every row once, in the requested order, ties
  across a page boundary included, filters kept; the last page has no `Link`; every field sorts
  both ways, accented names as a reader expects; the row a cursor ends on can change status, leave
  the filter or be deleted, and the next page still starts right after it; a `Link` never names
  the request's `Host`; a limit outside 1 to 100, an unknown sort or order → 400; a malformed,
  forged, cut or other sort's cursor → `400 Invalid cursor`; in the web app, a later page whose
  rows have all left the filter shows an empty state with Previous.
- **Search**: a fragment of an id, a plate, a place or a driver's name finds its transports,
  accents, case and separators aside (`garcia`, `García`, `vx658`, `658-CS`, `trp-001`); several
  words match in any order, each anywhere; a word never spans two fields (`csbilbao`); combined
  with a filter, a sort and the pages, the `Link` keeping `q`; a blank `q`, one without a letter or
  digit (`%`, `_`, `-`), one longer than 64 characters or a repeated `q` → 400; no match → `200 []`,
  a zero total and no `Link`; `search_text` is in no response. In the web app: nothing is asked
  before the typing pauses, one request for a word typed in one go, Enter at once; Escape and the
  clear button remove the search; Reset clears it; a filter changed during the wait is kept; Back
  leaves the search in one step and the field follows; a space typed between two words stays; the
  count of matches is announced.
- **Update**: unknown id → 404; an invalid status or an extra field → 400; the row updates in the
  list without a reload.
- **Data**: a redeploy keeps an admin's status change.
- **Routes**: a link opened signed out returns to that page after sign-in, its query included; a
  `next` that leaves the site (`//evil.com`, `https://evil.com`, `/\evil.com`, a tab the URL parser
  drops) goes home; `/login` opened signed in goes home, and so do `/` and an unknown path; a reload
  never shows the login page to a signed-in user; logout lands on `/login` with no page to return
  to, while an ended session keeps it.
- **List URL**: an invalid value in the URL reads as its default, never as a 400, a search the API
  would refuse included; a default never appears in it; Back after a filter or sort change returns
  to the view before, at its first page.

## 15. Out of scope

Named on purpose; the README links here.

| What | Why not now | What we would do |
|---|---|---|
| A grace window for a lost rotation response | a response lost after the commit (a reload in those milliseconds, an error after the commit, a proxy timeout) is rare and fails safe, to the login page | a short reuse interval for a token whose successor was never used (Auth0, Okta) |
| The client's own address behind the proxy | through Netlify the address is the edge's, so the login budget is in effect per account: anyone can keep one account locked out of the web app a minute at a time, never the others | the client address from Netlify's signed proxy header, or per-account backoff in a shared store |
| A per-client bound on argon2id's CPU | a client that changes the email at every attempt starts a new budget each time; three instances at most cap the cost | a looser second budget per address, or rate limiting at the edge (Cloud Armor) |
| Throttle counters shared across instances | three instances at most | a Redis store for `@nestjs/throttler` |
| An idle timeout | a 12 h session covers a shift | an idle expiry column checked at refresh |
| Pruning ended sessions | a login adds one small row, and an expired or revoked one stays: a few a day for a team of ops, and every session read goes by primary key, so the table's size costs nothing. The rows are also the only record of who signed in and when (`expires_at` less 12 h) | a scheduled delete of the sessions ended past a retention period, `expires_at` or `revoked_at` older than it (Cloud Scheduler running a Cloud Run job, or `pg_cron`); the retention is how long sign-ins must stay traceable |
| An admin action to revoke a user's sessions | the statement exists, the brief has no admin UI | an endpoint behind a new permission, and an index on `sessions.user_id` |
| A DML-only database role for the API | one app on its own instance | separate migration and runtime roles |
| Secrets kept out of Terraform state | the state bucket is locked down as a secret store | write-only arguments and ephemeral resources |
| Database resilience | the data is the seed | a regional private-IP instance, backups with point-in-time recovery, deletion protection, connection pooling |
| Fetch Metadata checks | no form-encoded endpoint exists, and `SameSite=Strict` with JSON-only bodies already closes CSRF | add them with the first form endpoint |
| Revocation at scale | one statement per request, two primary-key lookups, is cheap here | a Redis or Memorystore cache of revoked sessions and current roles in front of it |
| A base image pinned by digest | rebuilds should pick up Node's patches without a bot to move the pin | digest pins kept current by Renovate |
| Indexes for the other sort columns | ops read the list by schedule, which is indexed; a page sorted by another column reads and sorts every matching row: instant at 230, 90 ms on a million | an index `(column, id)` per sort the web app offers, and one per filter with it |
| A total that does not count | the count reads every matching row: instant at 230, 59 ms for 250,000 of a million | the planner's estimate, or "more than N" past a cap |
| A search that forgives | the search folds accents, case and separators (D20); a typo, a transliteration (`ss` for `ß`) or a word cut differently finds nothing | `pg_trgm`'s similarity on the same column and index, the closest first, once ops miss transports they know exist |
| Push updates | a 30 s refetch suits a demo | server-sent events |
| Concurrent admin edits | the last write wins | a version column, `If-Match`, 412 |
| Other services verifying tokens | one service | asymmetric keys and a JWKS endpoint |
| An audit log of status changes | not in the brief | `changed_by` and `changed_at`, or an events table |
| Drivers as an entity | the brief gives a name only, with no identifier to tell two drivers of the same name apart, and no story touches drivers; this tool's users are ops staff, and drivers have tools of their own | a `drivers` table (identity, self-employed status, documents) referenced by `driver_id`, the API still answering `driver_name` through a join; a driver calling this API would need a `driver` role and an ownership filter, since a driver sees only their own transports |
| Countries as a reference table | four markets fixed by the brief; a new one is a migration and a release, fine every few months | a `countries` table (ISO code, name, time zone, currency, active) referenced by `transports.country`, so opening a market is an insert, not a release; the web app reads the list from the API |
| SSO for ops staff | two demo accounts | OIDC with OTOQI's identity provider |
