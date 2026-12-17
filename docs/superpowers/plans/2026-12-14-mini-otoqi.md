# Mini OTOQI Implementation Plan

> **For agentic workers:** each block below is implemented by one fresh agent, on its own branch,
> ending in one pull request (protocol in "Execution protocol"). Steps use checkbox (`- [ ]`) syntax.

**Goal:** OTOQI's transport list behind an authenticated NestJS API and a React app, deployed on
Cloud Run and Netlify, tested and documented, delivered block by block as reviewable pull requests.

**Architecture:** a NestJS modular monolith (auth, authorization, transports) on PostgreSQL through
Prisma, sessions bound to JWT access tokens and rotating refresh cookies; a React + Vite SPA calling
its own origin's `/api`, proxied to the API; Terraform for GCP, Netlify for the web app.

**Tech Stack:** Node 24, TypeScript strict, NestJS 12 (ES modules), Prisma, PostgreSQL 17, argon2,
React 19, Vite, TanStack Query, Vitest (API and web), MSW, supertest, Testcontainers, Playwright,
Docker Compose, Terraform, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-14-mini-otoqi-design.md` (v5). Every agent reads it whole
before its block; this plan only adds the decisions the design leaves open.

## Global Constraints

- Every rule of the design's §2 applies to every task: ponytail, structure, clean code, no magic
  string or number, comments only for a why, no hacks, tests, tooling, Git and pull requests,
  definition of done.
- Repository: its own `.git`, origin `https://github.com/pompierninja/otoqi-test.git`; every git
  command runs at its root.
- Node 24 (`.nvmrc`), npm, `npm ci` in CI. Latest stable versions at install time, exact versions in
  the lockfile.
- English everywhere: code, docs, commits, PRs, UI copy.
- The roadmap (`docs/roadmap.md`, in the README until block 14) shows each block's state: a
  block's pull request flips its own row to ✅.
- Every commit and pull request carries the Claude Code attribution trailers (`Co-Authored-By`, and
  the working session's link), so the history shows which work an agent did.
- The contract's strings, verbatim: `Invalid credentials`, `Unauthorized`,
  `Forbidden — admin role required` (U+2014, produced by `ERROR_MESSAGES.forbidden(['admin'])`),
  `Transport not found`.
- No push to `main` after block 0; never force-push anything but the block's own branch
  (`--force-with-lease`).
- Types and shared constants have their own files (design §2, Structure): a type or interface in
  its module's or feature's `types/` folder, one per file; a constant read by more than one file in
  its owner's `*.constants.ts`. PR #15 (block 5) is the reference.
- The API is an ES module (NestJS 12): relative imports end in `.js`; tests run on Vitest
  (`vitest.config.ts` for unit tests, `vitest.config.e2e.ts` for e2e, files one at a time). Where a
  task below still says otherwise, PR #3 (block 1) is the reference.

### Shared names (decided once; later tasks use them as is)

| Name | Where | Value |
|---|---|---|
| `API_PREFIX`, `API_VERSION`, `API_ROOT`, `APP_OPTIONS` | `api/src/app.constants.ts` | `'api'`, `'1'`, `'/api/v1'`, `{ bodyParser: false }` |
| `SECOND_MS`, `MINUTE_MS`, `HOUR_MS` | `api/src/common/constants/time.constants.ts` | `1000` and its multiples: every duration is written in these units |
| `ERROR_MESSAGES` | `api/src/common/errors/error-messages.ts` | strings `invalidCredentials` ('Invalid credentials'), `unauthorized` ('Unauthorized'), `transportNotFound` ('Transport not found'), `invalidCursor` ('Invalid cursor'), `tooManyRequests` ('Too many requests'), `internal` ('Internal server error'); and `forbidden(roles: readonly string[])`, which gives 'Forbidden — admin role required' for `['admin']`, the roles joined by ' or ' |
| `DB_POOL_SIZE` | `api/src/database/database.constants.ts` | `3` (the seed's own pool, `SEED_POOL_SIZE` = `1`, at the top of `api/src/seed/seed.main.ts`) |
| `ARGON2_OPTIONS` | `api/src/modules/auth/auth.constants.ts` | `{ type: argon2id, memoryCost: 19_456, timeCost: 2, parallelism: 1 }` |
| `ACCESS_TOKEN_TTL_SECONDS` | same | `3600` |
| `SESSION_TTL_MS` | same | `12 * HOUR_MS` |
| `REFRESH_SECRET_BYTES` | same | `32` |
| `REFRESH_COOKIE` | same | name `'__Secure-refresh_token'`; options `httpOnly: true, secure: true, sameSite: 'strict', path: '/api/v1/auth'` built from `API_ROOT` and `AUTH_ROUTE` |
| `LOGIN_THROTTLE` | same | `{ ttl: MINUTE_MS, limit: 10 }`: the only throttler keeps the default name, so its headers carry no suffix |
| `AUTH_ROUTE`, `TRANSPORTS_ROUTE` | `auth.constants.ts`, `transports.constants.ts` | `'auth'`, `'transports'` |
| `MIN_PAGE_SIZE`, `DEFAULT_PAGE_SIZE`, `MAX_PAGE_SIZE` | `api/src/common/pagination/pagination.constants.ts` | `1`, `50`, `100` |
| `TOTAL_COUNT_HEADER`, `LINK_HEADER` | same | `'X-Total-Count'`, `'Link'` |
| `Permission` | `api/src/modules/authorization/permission.enum.ts` | `TransportsRead = 'transports:read'`, `TransportsUpdateStatus = 'transports:update-status'` |
| `IS_PUBLIC_KEY`, `PERMISSION_KEY` | next to their decorators | `'isPublic'`, `'permission'` |
| `DOCS_PATH` | `api/src/app.constants.ts` | `'api/docs'` (Swagger UI; the document at `api/docs-json`) |
| `API_BASE` | `web/src/shared/api/api.constants.ts` | `'/api/v1'` |
| `APP_LOCALE` | `web/src/features/transports/transports.constants.ts` | `'en-GB'` |
| `REFETCH_INTERVAL_MS` | `web/src/features/transports/transports.constants.ts` | `30_000` |
| `STATUS_TONE` | `web/src/features/transports/transports.constants.ts` | `Record<TransportStatus, Tone>` |
| `REFRESH_LOCK_NAME` | `web/src/features/auth/auth.constants.ts` | `'otoqi-refresh'` |
| Scripts, `api/package.json` | | `build`, `start`, `start:dev`, `lint`, `typecheck`, `test`, `test:e2e` (`vitest run --config vitest.config.e2e.ts`), `release` (`prisma migrate deploy && node dist/seed/seed.main.js`) |
| Scripts, `web/package.json` | | `dev`, `build`, `preview`, `lint`, `typecheck`, `test` (`vitest run`), `e2e` (`playwright test`) |

## Review Focus

1. A refresh cookie that is malformed (no dot, two dots, a `sid` that is not a UUID, an empty
   secret) gets 401, never 500: Prisma rejects a non-UUID value for a `@db.Uuid` column, so the
   `sid` is validated before any query. Test in Task 5.3.
2. A login body whose `email` or `password` is not a string (number, array, object) gets 400, never
   500: the `@Transform` lowercases strings only. Test in Task 5.1.
3. Two refreshes with the same secret at once: exactly one 200, and the session ends (documented
   behaviour). Test in Task 5.3.
4. Running the seed twice keeps 230 transports, 2 users, and an admin's changed status. Test in
   Task 3.2.
5. A 401 on the login form shows the credentials message and never triggers a refresh. Test in
   Task 8.1.
6. The row a page ends on changes status, leaves the filter or is deleted before the next page is
   read: the next page still starts right after it, no row skipped. Test in Task 6b.2.

---

## Execution protocol

The controller (the main session) runs blocks in order. For each block:

1. Branch `feat/<nn>-<name>` from `main`, or from the previous block's branch when that pull
   request is not merged yet (stacked).
2. Dispatch one `code-agent` (Opus, effort xhigh) with: the repository root, the branch, the design
   path, this plan's path and the block number, and this instruction: read the design whole, the
   Global Constraints, the block's tasks; work test-first; commit per design §2; run the design's
   definition of done (lint, typecheck, tests; re-read the diff against §2; re-read the design and
   the block for an exact match); push the branch; open the pull request with
   `gh pr create --base <base> --head <branch>`, title in commit format, body with Summary, Changes,
   How to test, Decisions, Out of scope, and the attribution lines; report the PR URL, the
   deviations and anything the candidate must decide.
3. The controller checks the pull request: CI green, files only from the block, no stray artefact.
   Then it tells the candidate the PR is ready.
4. After the candidate merges with "Rebase and merge", the controller pulls `main`; a stacked branch
   is rebased with `git rebase --onto main <old-base> <branch>` and pushed with
   `--force-with-lease`, and its PR is retargeted to `main`.

---

## Block 0: Repository (controller, straight to `main`)

**Files:** Create `.gitignore`, `.nvmrc`, `.editorconfig`, `.prettierrc`, `README.md`.

- [ ] **Step 1:** `git init -b main`, `git remote add origin https://github.com/pompierninja/otoqi-test.git`.
- [ ] **Step 2:** `.gitignore`: `node_modules/`, `dist/`, `coverage/`, `.env`, `*.tsbuildinfo`,
  `playwright-report/`, `test-results/`, `.terraform/`, `*.tfstate*`, `*.tfvars` (not
  `*.tfvars.example`), `.DS_Store`, `/docs/` (working documents and the brief stay local).
  `.nvmrc`: `24`. `.editorconfig`: utf-8, LF, 2 spaces, final newline. `.prettierrc`:
  `{ "singleQuote": true, "trailingComma": "all", "printWidth": 100 }`.
- [ ] **Step 3:** `README.md`: title "Mini OTOQI", one paragraph on what it is, and the headings of
  design §10 with "Coming with block N" under the ones not written yet.
- [ ] **Step 4:** `git status` shows only these five files; commit `chore: initialize repository`;
  `git push -u origin main`.

## Block 1: API skeleton (`feat/01-api-skeleton`)

### Task 1.1: Nest application and tooling

**Files:** Create `api/` (Nest scaffold), `api/.env.example`, `api/.dockerignore`.

- [ ] **Step 1:** Scaffold with `npx @nestjs/cli new api --package-manager npm --skip-git --strict`;
  delete the sample controller, service and their spec; `AppModule` imports nothing yet.
- [ ] **Step 2:** ESLint flat config with `typescript-eslint` type-checked rules,
  `@typescript-eslint/no-floating-promises`, `@typescript-eslint/no-misused-promises`,
  `@typescript-eslint/no-explicit-any` as errors; Prettier from the root `.prettierrc`. Scripts as in
  Shared names. `engines.node` `>=24`.
- [ ] **Step 3:** `api/.env.example` exactly as design §10.
- [ ] **Step 4:** `npm run lint && npm run typecheck && npm run build` pass; commit
  `build(api): scaffold nestjs application`.

### Task 1.2: Environment validation

**Files:** Create `api/src/config/env.validation.ts`, `api/src/config/env.validation.spec.ts`;
modify `api/src/app.module.ts`.

**Interfaces:** Produces `class EnvironmentVariables { DATABASE_HOST: string; DATABASE_PORT:
number; DATABASE_USER: string; DATABASE_PASSWORD: string; DATABASE_NAME: string; JWT_SECRET:
string; PORT: number }` and `validateEnvironment(config: Record<string, unknown>):
EnvironmentVariables`, used by `ConfigModule.forRoot({ isGlobal: true, validate:
validateEnvironment })`.

- [ ] **Step 1: Failing tests** in `env.validation.spec.ts`: `accepts a complete environment`
  (returns the ports as numbers); `rejects a missing <name>` for each database variable but the
  port; `rejects a JWT_SECRET under 32 bytes once decoded` (a base64 of 31 random bytes throws);
  `rejects a JWT_SECRET that is not base64`; `defaults PORT to 3000 and DATABASE_PORT to 5432`.
- [ ] **Step 2:** Run `npm test -- env.validation`: FAIL.
- [ ] **Step 3:** Implement with `class-transformer` `plainToInstance` and `class-validator`
  `validateSync`; the secret check decodes base64 and requires at least 32 bytes; the default port is
  a named constant.
- [ ] **Step 4:** Run: PASS. Commit `feat(api): validate the environment at boot`.

### Task 1.3: Errors and bootstrap

**Files:** Create `api/src/common/errors/error-messages.ts`,
`api/src/common/filters/http-exception.filter.ts`, `api/src/app.setup.ts`,
`api/vitest.config.e2e.ts`, `api/test/environment.ts`, `api/test/app.factory.ts`,
`api/test/app.e2e-spec.ts`; modify `api/src/main.ts`, `api/src/app.module.ts` (the filter as
`APP_FILTER`). Delivered in PR #3, which is the reference where this task differs.

**Interfaces:** Produces `API_PREFIX`, `API_VERSION`, `ERROR_MESSAGES`,
`configureApp(app: NestExpressApplication): void`, and in tests
`createTestApp(options?: { controllers?: Type[] }): Promise<NestExpressApplication>` (builds
`AppModule` plus the given controllers, calls `configureApp`, `init`).

- [ ] **Step 1: Failing e2e tests** in `app.e2e-spec.ts`: `answers an unknown route with 404 and an
  error body` (status 404, body has exactly one key `error`, a string); `sets Cache-Control no-store`
  on that response; `answers malformed JSON with 400 and an error body`
  (`POST /api/v1/anything`, `content-type: application/json`, body `{bad`); `does not expose
  X-Powered-By`.
- [ ] **Step 2:** Run `npm run test:e2e`: FAIL.
- [ ] **Step 3:** Implement `configureApp` per design §5.7: `setGlobalPrefix(API_PREFIX)`,
  `enableVersioning({ type: VersioningType.URI, defaultVersion: API_VERSION })`, JSON body parser
  only (create the app with `bodyParser: false`, then `app.useBodyParser('json')`), `helmet()`,
  `cookieParser()`, a middleware setting `Cache-Control: no-store`, `app.set('trust proxy', 1)`,
  `enableShutdownHooks()`. The filter, an `APP_FILTER`: an `HttpException` keeps its status with
  `{ error }` (an array of messages joined with `'; '`); anything else is logged and answered
  `500 { error: ERROR_MESSAGES.internal }` (Nest 12 already makes a body parser's 4xx an
  `HttpException`). `main.ts`: `NestFactory.create(AppModule,
  { bodyParser: false, logger: new ConsoleLogger({ json: true }) })`, `configureApp`, listen on the
  validated `PORT`.
- [ ] **Step 4:** Run: PASS. Commit `feat(api): shape every error and harden the bootstrap`.

### Task 1.4: Container and CI

**Files:** Create `api/Dockerfile`, `.github/workflows/ci.yml`.

- [ ] **Step 1:** Multi-stage Dockerfile per design §9.2 (`node:24-slim` at a pinned version tag,
  `npm ci`, build, `npm prune --omit=dev`, `USER node`, `CMD ["node", "dist/main.js"]`).
- [ ] **Step 2:** `ci.yml`: on `pull_request` and `push` to `main`; `permissions: contents: read`;
  job `api` (working directory `api`, `actions/setup-node` with `node-version-file: .nvmrc` and npm
  cache, `npm ci`, `lint`, `typecheck`, `test`, `test:e2e`). Every action pinned to a commit SHA,
  resolved with `gh api repos/<owner>/<repo>/commits/<tag> --jq .sha`, with the tag in a trailing
  comment.
- [ ] **Step 3:** `docker build -t otoqi-api api` succeeds; commit
  `build(api): add container image and ci checks`.
- [ ] **Step 4:** README "Development" and "Tests" gain the API commands; commit
  `docs: describe api development`.

## Block 2: Database (`feat/02-database`)

### Task 2.1: Schema, client and compose database

**Files:** Create `api/prisma/schema.prisma`, `api/prisma/migrations/*` (generated),
`api/prisma.config.ts`, `api/src/database/database.constants.ts`,
`api/src/database/database-url.ts`, `api/src/database/database-url.spec.ts`,
`api/src/database/prisma.service.ts`, `api/src/database/database.module.ts`, `docker-compose.yml`;
modify `api/src/app.module.ts`, `api/Dockerfile`.

**Interfaces:** Produces `databaseUrl(env: Pick<EnvironmentVariables, 'DATABASE_HOST' |
'DATABASE_PORT' | 'DATABASE_USER' | 'DATABASE_PASSWORD' | 'DATABASE_NAME'>): string` (user and
password through `encodeURIComponent`; a host starting with `/` goes in a `host` query parameter,
which is how `pg` reads a socket), used by `PrismaService` and `prisma.config.ts`; `PrismaService
extends PrismaClient` (injectable, connects on init, disconnects on destroy) exported by the global
`DatabaseModule`; generated `Role`, `TransportStatus`, `Country`.

- [ ] **Step 0: Failing tests** in `database-url.spec.ts`: `encodes credentials for a TCP host` (a
  password with `@` and `/`); `puts a socket directory in the host parameter`
  (`/cloudsql/project:region:instance`). Then implement `databaseUrl`; PASS.

- [ ] **Step 1:** Install `prisma` (runtime dependency: the release job runs it), `@prisma/client`,
  `@prisma/adapter-pg`, `pg`. Read Prisma's current documentation and settle: the generator and its
  output path inside `src` (gitignored), ES module output to match the API, `prisma.config.ts` with
  `import 'dotenv/config'`, the `PrismaPg` adapter with `max: DB_POOL_SIZE`. Record each in the PR's
  Decisions.
- [ ] **Step 2:** `schema.prisma` exactly as design §5.2.
- [ ] **Step 3:** `docker-compose.yml` with service `db` per design §9.1 (dev-only credentials
  `otoqi`/`otoqi`/`otoqi`, healthcheck `pg_isready -h 127.0.0.1 -U otoqi -d otoqi`, `start_period`).
  `docker compose up -d db`, then `npx prisma migrate dev --name init`; read the generated SQL.
- [ ] **Step 4:** `PrismaService`, `DatabaseModule` (`@Global`), imported by `AppModule`. Dockerfile
  runs `prisma generate` in the build stage (verify it needs no database URL, else pass a build-time
  placeholder through `prisma.config.ts`'s default and say so in Decisions); install `openssl` if the
  engine asks for it.
- [ ] **Step 5:** `npm run build` and `docker build` pass; commit `feat(db): define the schema with
  prisma`.

### Task 2.2: Database in the e2e harness and the release service

**Files:** Create `api/test/global-setup.ts`, `api/test/global-teardown.ts`,
`api/test/database.e2e-spec.ts`; modify `api/vitest.config.e2e.ts` (`globalSetup`),
`api/test/environment.ts`, `api/test/app.factory.ts`, `docker-compose.yml`,
`.github/workflows/ci.yml`.

**Interfaces:** Produces the e2e database: Vitest's global setup starts `postgres:17-alpine` with
`@testcontainers/postgresql`, runs `prisma migrate deploy` against it, and hands its host, port,
user, password and database to the test files as the five `DATABASE_*` variables (Vitest's
`provide`/`inject`, or the environment before the workers start), replacing the placeholders
`test/environment.ts` sets today; `createTestApp` uses them.

- [ ] **Step 1: Failing test** `database.e2e-spec.ts`: `serves the migrated schema` (through
  `PrismaService`, `transport.count()` resolves to `0` and `user.count()` to `0`).
- [ ] **Step 2:** Run `npm run test:e2e`: FAIL.
- [ ] **Step 3:** Implement global setup and teardown; compose service `release` (API image, command
  `npx prisma migrate deploy` for now, `depends_on: db: condition: service_healthy`).
- [ ] **Step 4:** Run: PASS; `docker compose up --build release` exits 0. Commit
  `test(db): run e2e tests against a migrated postgres`.

## Block 3: Seed (`feat/03-seed`)

### Task 3.1: CSV parsing

**Files:** Create `api/src/database/seed.ts`, `api/src/database/seed.spec.ts`,
`api/src/database/seed-data/transports.csv` (copied from `docs/transports.csv`); modify
`api/nest-cli.json` (CSV as an asset).

**Interfaces:** Produces `parseTransportsCsv(csv: string): Prisma.TransportCreateManyInput[]`.

- [ ] **Step 1: Failing tests** in `seed.spec.ts`: `parses the header and one row into a transport`
  (dates become `Date`, fields keep the dataset's names); `accepts CRLF and LF line endings`;
  `skips empty lines`; `throws on a line without eight fields`, naming the line number.
- [ ] **Step 2:** Run: FAIL. **Step 3:** Implement per design §5.3. **Step 4:** Run: PASS. Commit
  `feat(db): parse the transports dataset`.

### Task 3.2: Seeding

**Files:** Modify `api/src/database/seed.ts`; create `api/src/database/seed.main.ts`,
`api/src/modules/auth/auth.constants.ts` (with `ARGON2_OPTIONS` only for now),
`api/test/seed.e2e-spec.ts`; modify `api/test/global-setup.ts`, `docker-compose.yml`.

**Interfaces:** Produces `seedDatabase(prisma: PrismaClient): Promise<void>` and `DEMO_USERS` (the
brief's two accounts: emails, passwords, roles).

- [ ] **Step 1: Failing tests** in `seed.e2e-spec.ts`: `loads the 230 transports with the brief's
  distribution` (FR 72, DE 59, ES 57, IT 42); `loads the two demo users with argon2id hashes and
  their roles` (`argon2.verify` succeeds with the brief's passwords); `is idempotent and keeps an
  admin's change` (change one status, seed again, counts unchanged, the status still changed).
- [ ] **Step 2:** Run: FAIL.
- [ ] **Step 3:** Implement `seedDatabase` with `createMany({ skipDuplicates: true })`;
  `seed.main.ts` builds a client with `SEED_POOL_SIZE`, seeds, disconnects, exits non-zero on error;
  global setup seeds after migrating; `release` runs `npm run release`.
- [ ] **Step 4:** Run: PASS; `docker compose up --build release` exits 0 twice in a row. Commit
  `feat(db): seed the demo users and transports`.

## Block 4: Authorization (`feat/04-authorization`)

### Task 4.1: The permission matrix

**Files:** Create `api/src/modules/authorization/permission.enum.ts`,
`api/src/modules/authorization/role-permissions.ts`,
`api/src/modules/authorization/role-permissions.spec.ts`.

**Interfaces:** Produces `Permission`, `ROLE_PERMISSIONS: Record<Role, readonly Permission[]>`,
`permissionsOf(role: Role): readonly Permission[]`, `rolesGranting(permission: Permission):
Role[]`.

- [ ] **Step 1: Failing tests:** `grants viewers read only`; `grants admins read and status
  updates`; `names admin alone for status updates`. **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. Commit
  `feat(authz): define the role permission matrix`.

### Task 4.2: Deny-by-default guard

**Files:** Create `api/src/common/decorators/public.decorator.ts`,
`api/src/common/types/express-request.d.ts`,
`api/src/modules/authorization/decorators/require-permission.decorator.ts`,
`api/src/modules/authorization/guards/permissions.guard.ts`, `api/test/access.controller.ts`,
`api/test/authorization.e2e-spec.ts`; modify `api/src/app.module.ts`.

**Interfaces:** Produces `Public(): MethodDecorator & ClassDecorator`,
`RequirePermission(permission: Permission)`, `PermissionsGuard` as an `APP_GUARD`, and
`request.user?: { id: string; sessionId: string; role: Role }`. The test-only `AccessController`
(`/api/v1/test`) has `GET public` (`@Public()`), `GET readable`
(`@RequirePermission(TransportsRead)`), `GET undeclared` (no decorator); block 5 adds identities.

- [ ] **Step 1: Failing e2e tests:** `lets a public route through` (200); `refuses a protected route
  without an identity` (403, body exactly `{ error: ERROR_MESSAGES.forbidden(rolesGranting(
  Permission.TransportsRead)) }`, compared byte for byte); `refuses a route that declares no
  permission` (403, `{ error: 'Forbidden' }`). `ERROR_MESSAGES.forbidden` gains its empty case here:
  no roles gives `Forbidden`, with a unit test.
- [ ] **Step 2:** FAIL. **Step 3:** Implement per design §5.4 Guards (2). **Step 4:** PASS. Commit
  `feat(authz): refuse every route that declares no permission`.

## Block 5: Authentication (`feat/05-authentication`)

### Task 5.1: Login

**Files:** Modify `api/src/modules/auth/auth.constants.ts` (all constants of Shared names); create
`api/src/modules/auth/auth.module.ts`, `auth.controller.ts`, `auth.service.ts`,
`sessions.service.ts`, `dto/login.dto.ts`, `dto/token.response.ts`, `api/test/helpers.ts`,
`api/test/login.e2e-spec.ts`; modify `api/src/app.module.ts`.

**Interfaces:**
- `LoginDto { email: string; password: string }`; `TokenResponse { token: string; role: Role;
  expires_in: number; permissions: readonly Permission[] }`.
- `SessionsService.create(userId: string): Promise<{ sessionId: string; secret: string; expiresAt:
  Date }>` (stores `sha256(secret)`).
- `AuthService.login(email: string, password: string): Promise<IssuedSession | null>` where
  `IssuedSession = { response: TokenResponse; cookieValue: string; expiresAt: Date }`;
  `cookieValue` is `<sessionId>.<secret>`.
- Test helpers: `loginAs(app, role: Role): Promise<{ token: string; cookie: string }>` (sends a
  unique `X-Forwarded-For`), `signTestToken(payload: object, options?: SignOptions & { secret?:
  string }): string`.

- [ ] **Step 1: Failing e2e tests:** `logs the admin and the viewer in` (200, body keys exactly
  `token, role, expires_in, permissions`, `expires_in` 3600, the cookie's name and attributes per
  `REFRESH_COOKIE`, `Max-Age` 43200); `answers a wrong password and an unknown email with the same
  401` (`{ error: 'Invalid credentials' }` both); `accepts a padded, mixed-case email`;
  `answers a malformed, non-JSON or non-string body with 400`; `throttles the 11th login from one
  address within a minute` (429, `{ error: ERROR_MESSAGES.tooManyRequests }`, its own address and
  email).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implement per design §5.4 Login: `JwtModule.registerAsync` (secret from
  `ConfigService`, HS256, `ACCESS_TOKEN_TTL_SECONDS`, verify with `algorithms: ['HS256']`);
  `ThrottlerModule.forRoot([LOGIN_THROTTLE])` with `errorMessage`, `ThrottlerGuard` on the login
  route only; the dummy hash computed in `onModuleInit` with `ARGON2_OPTIONS`; the email transform
  lowercases and trims strings only; the token's claims `user_id`, `role`, `sid`.
- [ ] **Step 4:** PASS. Commit `feat(auth): log users in with argon2id and session-bound tokens`.

### Task 5.2: The authentication guard

**Files:** Create `api/src/modules/auth/guards/auth.guard.ts`, `api/test/access.e2e-spec.ts`;
modify `api/src/app.module.ts` (`AuthGuard` registered before `PermissionsGuard`),
`api/test/access.controller.ts` (adds `GET admin-only` with `TransportsUpdateStatus`).

**Interfaces:** `SessionsService.isLive(sessionId: string): Promise<boolean>`.

- [ ] **Step 1: Failing e2e tests:** `it.each` over missing header, `Basic` scheme, expired token,
  token signed with another secret, `alg: none`, HS512 with the right secret → 401
  `{ error: 'Unauthorized' }`; `accepts a lowercase bearer scheme`; `lets a viewer read`;
  `refuses a viewer an admin-only route with the contract's 403`; `refuses a token whose session is
  revoked or expired` (backdate `expires_at`, set `revoked_at`).
- [ ] **Step 2:** FAIL. **Step 3:** Implement per design §5.4 Guards (1). Block 4's "without an
  identity" case now meets `AuthGuard` first: it expects 401, and the 403 cases run with a viewer's
  token. **Step 4:** PASS. Commit `feat(auth): verify each token against its live session`.

### Task 5.3: Refresh and logout

**Files:** Modify `auth.controller.ts`, `auth.service.ts`, `sessions.service.ts`; create
`api/test/session.e2e-spec.ts`.

**Interfaces:**
- `SessionsService.rotate(sessionId: string, secret: string): Promise<{ secret: string; userId:
  string; expiresAt: Date } | null>`; on a failed compare-and-set it revokes a live session and logs
  the reuse warning, then returns `null`.
- `SessionsService.revoke(sessionId: string, secret: string): Promise<void>`.
- `AuthService.refresh(cookieValue: string | undefined): Promise<IssuedSession | null>` (the role
  re-read from the database), `AuthService.logout(cookieValue: string | undefined): Promise<void>`.
- `parseRefreshCookie(value: string): { sessionId: string; secret: string } | null` (private to the
  auth module; `null` for anything but a UUID, a dot and a non-empty secret).

- [ ] **Step 1: Failing e2e tests:** `rotates the refresh cookie and returns a new token`;
  `revokes the session when an old secret comes back` (the old cookie → 401, then the rotated cookie
  → 401, then the access token → 401); `lets exactly one of two simultaneous refreshes through`;
  `answers a malformed cookie with 401` (`it.each`: no dot, two dots, non-UUID `sid`, empty secret);
  `answers a refresh without a cookie with 401 and no Set-Cookie`; `ends the session on logout`
  (204, the cookie cleared with `REFRESH_COOKIE`'s path, the access token → 401);
  `answers a logout without a cookie with 204 and no Set-Cookie`; `refuses a refresh past the
  session's end`; `puts a changed role in the next refreshed token` (its own user).
- [ ] **Step 2:** FAIL. **Step 3:** Implement per design §5.4 Refresh and Logout. **Step 4:** PASS.
  Commit `feat(auth): rotate refresh secrets and revoke reused ones`.
- [ ] **Step 5:** README "API" gains the auth endpoints with `curl` examples (cookie jar for
  refresh); commit `docs: document the auth endpoints`.

## Block 5b: API reference (`feat/05b-openapi`)

### Task 5b.1: The OpenAPI document and Swagger UI

**Files:** Create `api/src/openapi.ts`, `api/src/common/errors/error.response.ts`,
`api/test/openapi.e2e-spec.ts`; modify `api/src/app.setup.ts`, the auth controller and DTOs,
`README.md`.

**Interfaces:** `setupOpenApi(app: NestExpressApplication): void`, called by `configureApp` after
the prefix and versioning; `DOCS_PATH`; `class ErrorResponse { error: string }`.

- [ ] **Step 1: Failing e2e tests** in `openapi.e2e-spec.ts`: `serves the OpenAPI document`
  (`GET /api/docs-json` → 200, title `Mini OTOQI API`, version from `API_VERSION`); `documents every
  auth route` (`/api/v1/auth/login`, `/refresh`, `/logout`, each with its success and error
  responses); `declares the bearer and the refresh cookie security schemes`; `serves Swagger UI`
  (`GET /api/docs` → 200 HTML, and its init script is served, not blocked by helmet's CSP).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Install `@nestjs/swagger` (latest stable supporting NestJS 12). `DocumentBuilder`:
  title, a one-line description, version, `addBearerAuth()`, `addCookieAuth(REFRESH_COOKIE.name)`.
  `TokenResponse` becomes a class (an interface leaves no metadata for Swagger to read). Annotate
  the auth controller (`@ApiTags('auth')`, `@ApiOperation`, `@ApiOkResponse({ type:
  TokenResponse })`, `@ApiNoContentResponse`, `@ApiBadRequestResponse`, `@ApiUnauthorizedResponse`,
  `@ApiTooManyRequestsResponse`, each error with `type: ErrorResponse`, `@ApiCookieAuth` on refresh
  and logout) and the DTOs (`@ApiProperty` with an example: the brief's admin email). No Swagger
  CLI plugin. If helmet's CSP blocks Swagger UI, relax it for the docs path only, and say why in the
  PR's Decisions.
- [ ] **Step 4:** PASS. Commit `feat(api): publish an openapi reference of the auth routes`.
- [ ] **Step 5:** README: an "API reference" line under API with the local URL
  (`http://localhost:3000/api/docs`; the public one comes with block 12), and block 5b's Roadmap
  row; commit `docs: link the api reference`.

## Block 6: Transports API (`feat/06-transports`)

### Task 6.1: List

**Files:** Create `api/src/modules/transports/transports.module.ts`, `transports.controller.ts`,
`transports.service.ts`, `dto/list-transports.query.ts`, `api/test/transports.e2e-spec.ts`; modify
`api/src/app.module.ts`.

**Interfaces:** `TransportsService.list(filters: { status?: TransportStatus; country?: Country }):
Promise<Transport[]>` with one `TRANSPORT_SELECT` of the eight dataset fields, ordered
`scheduled_at` then `id`.

- [ ] **Step 1: Failing e2e tests:** `lists the 230 transports for both roles, each with exactly the
  dataset's eight fields, ordered by scheduled_at then id`; `filters by country` (FR 72);
  `filters by status` (every row matches); `combines both filters`; `answers an unknown value or
  parameter with 400` (`?status=atrisk`, `?foo=1`); `answers no match with an empty array`;
  `refuses a request without a token with 401`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. Commit
  `feat(transports): list transports with status and country filters`.

### Task 6.2: Status update

**Files:** Create `dto/update-transport-status.dto.ts`; modify the controller and service and
`transports.e2e-spec.ts`.

**Interfaces:** `TransportsService.updateStatus(id: string, status: TransportStatus):
Promise<Transport | null>` (`P2025` → `null`).

- [ ] **Step 1: Failing e2e tests:** `lets an admin change a status and keeps it` (200, the
  transport, the next list shows it; a status different from the current one); `accepts the current
  status again`; `refuses a viewer with the contract's 403, even with an invalid body`;
  `answers an unknown id with 404 and the contract's message`; `answers an invalid status, a missing
  status or an extra field with 400`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. Commit
  `feat(transports): let admins update a transport status`.
- [ ] **Step 5:** Both routes documented like the auth routes (`@ApiTags('transports')`,
  `@ApiBearerAuth`, `@ApiQuery` for the optional filters, a `TransportResponse` with `@ApiProperty`
  and its enums), and `openapi.e2e-spec.ts` extended to both paths.
- [ ] **Step 6:** README "API" gains both transport endpoints with `curl` examples; commit
  `docs: document the transport endpoints`.

## Block 6b: Pagination (`feat/06b-pagination`)

Added after block 6, when server-side pagination became functional, not optional. It reverses the
design's first D12 (the whole array, sorted in the browser) and keeps the brief's body: an array.

### Task 6b.1: Postgres on Debian

**Files:** Modify `docker-compose.yml`, `api/test/global-setup.ts`.

- [ ] **Step 1:** Check how each image sorts `Müller`, `Mueller`, `Muller`, `García`, `Garcia`:
  `postgres:17-alpine` reports `en_US.utf8` but musl compares bytes, so `María López` sorts after
  `Miguel Fernández`; Debian's glibc sorts by `en_US.utf8`, as Cloud SQL's default does.
- [ ] **Step 2:** Compose and Testcontainers on `postgres:17-trixie` (the release pinned with the
  major version: a new glibc can reorder text in existing indexes), a why comment in each. The e2e
  suite passes. Commit `build(db): sort text in dev and tests as cloud sql does`.

### Task 6b.2: Keyset pagination and server-side sort

**Files:** Create `api/src/modules/transports/page-cursor.ts`, `page-cursor.spec.ts`,
`types/transport-field.ts`, `types/page-position.ts`, `types/transport-page-query.ts`,
`types/transport-page.ts`, `api/prisma/migrations/*_index_the_transport_list/`; modify
`transports.constants.ts` (it now holds `TRANSPORT_SELECT`), `dto/list-transports.query.ts`,
`transports.service.ts`, `transports.controller.ts`, `api/src/common/errors/error-messages.ts`,
`api/prisma/schema.prisma`, `api/test/transports.e2e-spec.ts`, `api/test/openapi.e2e-spec.ts`.

**Interfaces:**
- `ListTransportsQuery` gains `sort: TransportField = DEFAULT_SORT` (`@IsIn(SORT_FIELDS)`, the keys
  of `TRANSPORT_SELECT`), `order: Prisma.SortOrder = asc`, `limit: number = DEFAULT_PAGE_SIZE` (an
  integer from `MIN_PAGE_SIZE` to `MAX_PAGE_SIZE`) and `cursor?: string`.
- `TransportsService.list(query: TransportPageQuery): Promise<TransportPage>`: the filters, `sort`,
  `order`, `limit` and `after?: PagePosition` in; `{ transports, total, hasNext }` out, from a count
  and `limit + 1` rows in one repeatable-read `$transaction`.
- `formatCursor(row: TransportResponse, sort: TransportField): string` and
  `parseCursor(cursor: string, sort: TransportField): PagePosition | null`, where
  `PagePosition = { value: string; id: string }`: base64url JSON, read back only when its value can
  be one of the sorted field's (an instant as `toISOString()` writes it, an enum's own value).

- [ ] **Step 1: Failing tests.** In `transports.e2e-spec.ts`, following the `Link` header rather
  than rebuilding URLs: `returns the first page of 50 with the total and a next link` (both roles,
  the eight fields); `walks every page once by following the links` (230 unique ids in the requested
  order, by `scheduled_at`, by `status` descending and by `driver_name`, seven a page so ties fall
  across boundaries); `sorts by every field both ways` (text compared with `Intl.Collator('en-US')`,
  enums in their declared order); `keeps the filters across pages` (FR: 72 on every page);
  `answers the last page without a next link`; `links the next page by its path, whatever the Host
  header says`; `continues after the last row of a page once that row has left the list` (its
  status changed, or it was deleted); `rejects a limit out of bounds, an unknown sort and a
  malformed cursor with 400`; `rejects a cursor cut short or made for another sort with 400`. The
  filter tests read every page. In `page-cursor.spec.ts`: a cursor reads back its row's position;
  anything else is refused. In `openapi.e2e-spec.ts`: the six query parameters with their enums,
  bounds and defaults, and both headers on the 200.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implement per design §5.5 and D12. The page's `where` is the filters `AND` the
  rows after the cursor: `sort >= value AND (sort > value OR id > cursor id)` (`<=`, `<` when
  descending); the first bound repeats the `OR`'s, and is what lets Postgres start the index scan
  at the cursor. Prisma compares an enum by equality only, so an enum's bounds are the `in` lists
  of its values on each side. Not Prisma's own `cursor`: it re-reads its row, so `skip: 1` drops a
  live row once the cursor's row has left the filter, a deleted row ends the list, and its `OR`
  makes Postgres walk the index from its start. The controller sets `X-Total-Count`, and `Link`
  from `request.originalUrl` with the cursor replaced, keeping its path and query only. The
  indexes of design §5.2 through `prisma migrate dev --name index_the_transport_list`; `EXPLAIN`
  on the seed (a sequential scan at 230 rows, the indexes with `enable_seqscan = off`) and on a
  million rows (the indexes on their own).
- [ ] **Step 4:** PASS. Commit `feat(transports): page and sort the list on the server`.
- [ ] **Step 5:** Design (§1, §5.2, §5.5, §6.4, §14, §15, D12), this block, and the README (the
  API table, a `curl -i` example, the Roadmap row); commit `docs: describe the paged transport
  list`.

## Block 7: Web skeleton (`feat/07-web-skeleton`)

### Task 7.1: Application, design tokens and controls

**Files:** Create `web/` (Vite React TS), `web/src/shared/styles/tokens.css`, `base.css`,
`web/src/shared/ui/Button.tsx`, `Select.tsx`, `TextField.tsx` and their CSS Modules,
`web/vite.config.ts`.

- [ ] **Step 1:** `npm create vite@latest web -- --template react-ts`; strict TS; ESLint
  type-checked plus `eslint-plugin-react-hooks`; Prettier; scripts as in Shared names; remove the
  template's demo files.
- [ ] **Step 2:** Tokens and base styles per design §6.1 (colours named after OTOQI's, the pill
  radius, spacing and type scale as custom properties; DM Sans through `@fontsource-variable/dm-sans`).
  `Button` variants `primary`, `dark`, `outline`; `TextField` with a leading icon slot and a label;
  `Select` styled like the inputs.
- [ ] **Step 3:** `vite.config.ts`: `/api` proxied to `process.env.API_PROXY_TARGET ??
  'http://localhost:3000'` for `server` and `preview`; `build.assetsInlineLimit: 0`.
- [ ] **Step 4:** `npm run lint && npm run typecheck && npm run build` pass; commit
  `build(web): scaffold the react application with otoqi's tokens`.

### Task 7.2: HTTP client and test harness

**Files:** Create `web/src/shared/api/http.ts`, `web/src/shared/api/http.test.ts`,
`web/src/test/setup.ts`, `web/src/test/server.ts`; modify `vite.config.ts` (Vitest, jsdom),
`.github/workflows/ci.yml` (job `web`).

**Interfaces:** `API_BASE`; `class ApiError extends Error { status: number }`;
`http<T>(path: string, init?: RequestInit): Promise<T>` (JSON in and out, `credentials:
'same-origin'`, `undefined` for 204, `ApiError` with the server's `error` message otherwise).

- [ ] **Step 1: Failing tests** (MSW): `returns the parsed body`; `returns undefined for 204`;
  `throws an ApiError with the status and the server's message`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS; CI job `web` runs lint, typecheck,
  test, build. Commit `feat(web): add the http client and test harness`.

## Block 8: Web auth (`feat/08-web-auth`)

### Task 8.1: Session plumbing

**Files:** Create `web/src/features/auth/auth.constants.ts`, `types/role.ts`, `types/permission.ts`,
`types/session.ts`, `api/authApi.ts`, `session/sessionStore.ts`, `session/refreshSession.ts`,
`session/authorizedFetch.ts`, `session/authorizedFetch.test.ts`, `hooks/useCan.ts`.

**Interfaces:**
- `Permission` and `Role` enums (mirrors of the API's values); `Session = { token: string; role:
  Role; permissions: readonly Permission[] }`.
- `authApi.login(email, password): Promise<Session>`, `authApi.refresh(): Promise<Session>`,
  `authApi.logout(): Promise<void>`.
- `sessionStore`: `getSession(): Session | null`, `setSession(session: Session): void`,
  `clearSession(): void`, `useSession(): Session | null` (`useSyncExternalStore`).
- `refreshSession(): Promise<Session>` (one shared promise, inside
  `navigator.locks.request(REFRESH_LOCK_NAME, …)`; clears the store on failure).
- `authorizedFetch<T>(path: string, init?: RequestInit): Promise<T>`; `useCan(permission:
  Permission): boolean`.

- [ ] **Step 1: Failing tests** (MSW): `retries once after refreshing on a 401`; `refreshes once for
  two concurrent 401s`; `treats a second 401 as final`; `clears the session when the refresh is
  refused`; `does not refresh when the login itself answers 401`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement per design §6.3. **Step 4:** PASS. Commit
  `feat(web): keep the session in memory and refresh it once`.

### Task 8.2: Boot, login and shell

**Files:** Create `web/src/app/App.tsx`, `web/src/app/AppShell.tsx` (+ CSS Module),
`web/src/features/auth/auth.copy.ts`, `types/credentials.ts`, `hooks/useLogin.ts`,
`hooks/useLogout.ts`, `helpers/loginErrorMessage.ts` (+ test), `components/LoginPage.tsx` and
`components/AccountControls.tsx` (+ CSS Modules), `LoginPage.test.tsx`, `web/src/app/App.test.tsx`,
`web/src/test/renderWithProviders.tsx`; modify `web/src/main.tsx`.

- [ ] **Step 1: Failing tests:** `signs in and shows the shell`; `shows "Invalid email or password."
  on 401 and 400`; `shows "Too many attempts. Try again in a minute." on 429`; `clears the previous
  user's cached data at login`; `restores the session at boot without showing the login page`;
  `shows the login page at boot when the refresh is refused`; `returns to the login page after
  logout`; `keeps the shell and shows the error when logout fails`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement per design §6.1 (login screen) and §6.3: one
  `QueryClient` in `main.tsx`, above both screens; login and logout are mutations (`useLogin`,
  `useLogout`) that clear its cache; the boot refresh stays an effect, not a query; copy in named
  constants. **Step 4:** PASS. Commit `feat(web): sign in, restore the session and sign out`.

## Block 9: Web transports (`feat/09-web-transports`)

### Task 9.1: Types and helpers

**Files:** Create `web/src/features/transports/transports.constants.ts` (`APP_LOCALE`,
`STATUS_TONE`); `types/transport.ts`, `types/transportStatus.ts`, `types/country.ts`,
`types/sortKey.ts`, `types/tone.ts`; `helpers/nextCursor.ts`, `helpers/formatScheduledAt.ts`,
`helpers/countryName.ts`, each with its `.test.ts`.

**Interfaces:** `Transport` (the eight wire fields), `TransportStatus`, `Country`;
`SortKey = keyof Transport` (the API's `sort`); `nextCursor(link: string | null): string | null`
(the `cursor` of a `Link: <…>; rel="next"` header); `formatScheduledAt(iso: string): string`,
`countryName(code: Country): string`; `STATUS_TONE: Record<TransportStatus, Tone>`. Rows are never
sorted in the browser: the API sorts (design §6.4).

- [ ] **Step 1: Failing tests:** `reads the cursor of a next link`; `finds none without a link`;
  `formats a UTC instant in the viewer's zone with its abbreviation` (run with `TZ=Europe/Paris`:
  `2025-05-18T08:00:00Z` contains `10:00` and `CEST`); `names a country` (`FR` → `France`).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. Commit
  `feat(web): format transports and read the next page`.

### Task 9.2: Page

**Files:** Create `api/transportsApi.ts`, `api/transportKeys.ts`, `hooks/useTransports.ts`,
`hooks/useUpdateTransportStatus.ts`, `components/TransportsPage.tsx`, `FilterBar.tsx`,
`TransportTable.tsx`, `StatusBadge.tsx`, `StatusSelect.tsx` (+ CSS Modules),
`components/TransportsPage.test.tsx`, `transports.copy.ts`; modify `AppShell.tsx` and
`web/src/test/renderWithProviders.tsx` (a session with the given permissions).

**Interfaces:** `transportsApi.list(query): Promise<TransportPage>`, where `query` is the
filters, `sort`, `order` and `cursor`, and `TransportPage` the rows with `total` (`X-Total-Count`)
and `nextCursor` (from `Link`): the list call reads the response's headers, not only its JSON;
`transportsApi.updateStatus(id, status): Promise<Transport>`; `transportKeys.all`,
`transportKeys.list(query)`; `useTransports(query)`; `useUpdateTransportStatus()`.

- [ ] **Step 1: Failing tests** (MSW, `renderWithProviders` with a session): `shows the brief's
  columns`; `sends the chosen filters and leaves "All" out`; `sends the clicked column's sort and
  order, and marks it with aria-sort`; `shows the total from X-Total-Count`; `pages forward with the
  Link's cursor and back to the page before`; `starts again from the first page when a filter or
  the sort changes`; `shows badges and no select to a viewer`; `lets an admin change a status and
  shows it after the refetch` (PATCH body `{ status }`, then the list's new value); `says why on the
  row when the update fails`; `shows the empty state`; `shows the error state with a retry`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement per design §6.1 and §6.4. **Step 4:** PASS. Commit
  `feat(web): list, filter, sort, page and update transports`.

## Block 9b: Polish (`feat/09b-polish`)

Design §6.5 is the contract. Run after block 9, on the real screens.

### Task 9b.1: Feedback components

**Files:**
- Create `web/src/shared/ui/Alert.tsx` (replacing `ErrorMessage.tsx`), `Spinner.tsx`,
  `EmptyState.tsx` and `SkeletonRows.tsx`, each with its CSS Module.
- Modify the login page, the account controls, the transports page and the table, and their copy
  files.

- [ ] **Step 1: Failing tests:**
  - `announces a sign-in error as an alert and focuses the first field`;
  - `tells a user whose session ended to sign in again`;
  - `shows no notice on a first visit`;
  - `shows skeleton rows while the list first loads`;
  - `offers to reset the filters when nothing matches`;
  - `confirms a status change on its row`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement per §6.5. **Step 4:** PASS. Commit
  `feat(web): give every state clear feedback`.

### Task 9b.2: Motion, layout and accessibility

- [ ] **Step 1:** The motion, layout and accessibility points of §6.5, in the CSS Modules and the
  tokens.
- [ ] **Step 2:** Screenshots at 1280px and 390px of every state §6.5 lists, read against §6.1 and
  the no-slop list.
  - The PR shows them: committed under `docs/screenshots/` only if they stay small; otherwise
    attached to the PR.
- [ ] **Step 3:** Lint, typecheck, test and build pass. Commit
  `style(web): polish motion, layout and accessibility`.

## Block 10: Full stack locally (`feat/10-compose-flows`)

### Task 10.1: Compose stack

**Files:** Create `web/Dockerfile`; modify `docker-compose.yml`, README "Quick start".

- [ ] **Step 1:** Services `api` (depends on `release` completed successfully, port 3000,
  dev-only `JWT_SECRET`) and `web` (builds the SPA, serves `vite preview` on 8080,
  `API_PROXY_TARGET=http://api:3000`).
- [ ] **Step 2:** `docker compose up --build --wait` then a manual login with both accounts at
  `http://localhost:8080`; commit `build: run the whole stack with docker compose`.

### Task 10.2: Browser flows

**Files:** Create `web/playwright.config.ts`, `web/tsconfig.e2e.json`, `web/e2e/flows.spec.ts`;
modify `web/package.json` (`e2e`), `web/tsconfig.json`, `ci.yml` (job `flows`).

The flows show the browser layer, not a second copy of the Vitest suites: the happy path and the
critical case, two tests, selectors by role and label only.

- [ ] **Step 1: Tests** (Chromium, `baseURL` `http://localhost:8080`, no `webServer`: the compose
  stack is the server; traces on first retry, one retry in CI):
  - `lets an admin filter, change a status and keep it across a reload`: filter by a country through
    the searchable combobox, change a row's status with its select and see it saved without a
    reload, reload and still be signed in with the new status; the row's status is restored at the
    end, so the test reruns on the same database;
  - `shows a viewer badges and no status control`.
- [ ] **Step 2:** Run against the compose stack: PASS. CI job `flows`: `docker compose up --build
  --wait`, install Chromium, `npm run e2e`, the report uploaded on failure, `docker compose down
  -v`; `deploy` needs it. Commit `test(web): cover the main flows in a browser`.

## Block 11: Infrastructure (`feat/11-infra`)

**Needs from the candidate before starting:** a GCP project with billing, its id and region; a
state bucket name. The controller asks for them when block 10 is merged.

### Task 11.1: Terraform

**Files:** Create `infra/backend.tf`, `variables.tf`, `database.tf`, `secrets.tf`, `iam.tf`,
`registry.tf`, `run.tf`, `wif.tf`, `outputs.tf`, `terraform.tfvars.example`; modify `ci.yml` (job
`terraform`: `fmt -check`, `init -backend=false`, `validate`).

- [ ] **Step 1:** Write the resources of design §9.2, the WIF condition on
  `assertion.repository_id`, `assertion.repository_owner_id` and `assertion.ref ==
  'refs/heads/main'`; Cloud Run service and job on a public placeholder image with
  `lifecycle { ignore_changes }` on the image; outputs: the service URL, the deployer and runtime
  accounts, the WIF provider name, the registry path.
- [ ] **Step 2:** `terraform fmt -check` and `terraform validate` pass; commit
  `feat(infra): provision cloud run, cloud sql and secrets`.
- [ ] **Step 3:** README "Deploy" first-time section; commit `docs: describe the first deployment`.

## Block 12: Delivery (`feat/12-deploy`)

**Needs from the candidate:** the Netlify site linked to the repository (one click in Netlify's UI),
and the first `terraform apply` run with their credentials, or their go for the controller to run
it.

### Task 12.1: Deploy job, Netlify and first release

**Files:** Modify `ci.yml` (job `deploy`); create `netlify.toml`; modify `README.md`.

- [ ] **Step 1:** Job `deploy`: on push to `main` only, `needs` every check, `permissions:
  id-token: write`, `concurrency: { group: deploy, cancel-in-progress: false }`; WIF auth; build and
  push `<registry>/api:<sha>`; `gcloud run jobs update otoqi-release --image …` then `gcloud run jobs
  execute otoqi-release --wait`; `gcloud run deploy otoqi-api --image …`.
- [ ] **Step 2:** `netlify.toml` per design §9.2 with the service URL from the Terraform output.
- [ ] **Step 3:** After the merge, verify on the live URLs with both accounts (private window for
  the second): login, filters, an admin update, a viewer's 403, a reload; and with `curl` against
  `https://…/api/v1`.
- [ ] **Step 4:** README completed: live URLs first, every section of design §10, §15 as "Out of
  scope", "How AI was used"; commit `docs: complete the readme`.

## Block 13: Routes (`feat/13-routes`)

Added after the delivery: a home dashboard and links ops can share call for real URLs. It reverses
the design's "no router" (D17); design §6.3 and §6.4 are the contract.

### Task 13.1: Routes and the session's layouts

**Files:** Create `web/src/app/app.constants.ts` (`AppPath`, `NEXT_PARAM`), `routes.tsx`,
`RequireSession.tsx`, `RequireNoSession.tsx`, `helpers/safeNextPath.ts` (+ test),
`features/auth/types/signOutReason.ts`; modify `App.tsx` (the root layout), `AppShell.tsx` (the
navigation and an `Outlet`), `main.tsx`, `sessionStore.ts`, `test/renderWithProviders.tsx` (a
memory router), `App.test.tsx`.

- [ ] **Step 1: Failing tests:** `safeNextPath` keeps a path of the app and sends home `null`, `''`,
  `//evil.com`, `/\evil.com`, `https://evil.com` and a tab the URL parser drops; a link opened signed
  out returns after sign-in; `/login` signed in, `/` and an unknown path go home; the navigation
  marks the page on screen; logout lands on `/login` without `next`; an ended session keeps it.
- [ ] **Step 2:** FAIL. **Step 3:** Implement with `react-router` (latest stable, data mode, no
  loaders). **Step 4:** PASS. Commit `feat(web): route the app with react router`.

### Task 13.2: The list's view in the URL

**Files:** Create `features/transports/helpers/parseListView.ts`, `listViewSearch.ts`,
`toSearchParams.ts` (each + test), `hooks/useTransportsSearch.ts`; modify `TransportsPage.tsx`,
`useCursorStack.ts` (the stack belongs to one view), `TransportsPage.test.tsx`.

- [ ] **Step 1: Failing tests:** a shared link's every value is read, an invalid one falls back to
  its default, the defaults are never written; in the page, the URL's filters reach the API, a
  change is written without defaults, Back returns to the view before at its first page.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. Commit
  `feat(web): keep the list's filters and sort in the url`.

### Task 13.3: Home dashboard

**Files:** Create `web/src/app/HomePage.tsx` (+ CSS Module, + test), `features.ts`,
`features/transports/hooks/useTransportCounts.ts`, `components/TransportsSummary.tsx` (+ CSS
Module); modify `transportsApi.ts` (`count`), `transportKeys.ts` (`count`).

- [ ] **Step 1: Failing tests:** the tile shows the total and the at-risk count, each a `limit=1`
  request, and links to `/transports?status=atRisk`; failed counts keep the links.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. Commit
  `feat(web): count the transports and those at risk on the home page`.

### Task 13.4: Flows and docs

- [ ] **Step 1:** `flows.spec.ts`: the admin lands on `/home`, opens `/transports?country=FR`
  directly, changes a status and keeps both across a reload; the viewer reaches the list through
  the home tile. Two passing runs on the compose stack. Commit
  `test(web): follow the routes in the browser flows`.
- [ ] **Step 2:** Design (§6, §7, §11, D13, D17, §14), this block, the README's app section and
  Roadmap row. Commit `docs: describe the routes`.

## Block 14: Search (`feat/14-search`)

Added after block 13: ops find a transport by its ID, plate, places or driver. Design §5.2 (the
search column), §5.5 (`q`), §6.4 (the field), D20 and §14 are the contract. One pull request; its
two tasks touch disjoint files (`api/`, `web/`), so each runs in its own worktree and the controller
joins them on `feat/14-search` before opening the pull request.

### Task 14.1: The search on the API

**Files:** Create `api/prisma/migrations/<timestamp>_search_transports/migration.sql`,
`api/src/modules/transports/search-key.ts` (+ spec); modify `api/prisma/schema.prisma`,
`transports.constants.ts`, `dto/list-transports.query.ts`, `types/transport-filters.ts`,
`transports.service.ts`, `api/test/transports.e2e-spec.ts`, `api/test/openapi.e2e-spec.ts`; the
README's API section.

**Interfaces:**
- SQL `search_key(text) RETURNS text`, `LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE`:
  `lower(regexp_replace(normalize($1, NFD), '[^[:alnum:]]+', '', 'g'))`. Every function it calls is
  immutable (`concat_ws` is not, hence `||`).
- Column `search_text text NOT NULL GENERATED ALWAYS AS (search_key(id) || ' ' ||
  search_key(vehicle_plate) || ' ' || search_key(from_location) || ' ' || search_key(to_location)
  || ' ' || search_key(driver_name)) STORED`; index `GIN (search_text gin_trgm_ops)`; the
  migration starts with `CREATE EXTENSION IF NOT EXISTS pg_trgm`.
- Schema: `search_text String @default(dbgenerated("<the expression prisma db pull --print
  reports>"))` and `@@index([search_text(ops: raw("gin_trgm_ops"))], type: Gin)`.
- `SEARCH_MAX_LENGTH = 64` in `transports.constants.ts`.
- `ListTransportsQuery.q?: string`: trimmed (`@Transform`, strings only), `@IsString`,
  `@MaxLength(SEARCH_MAX_LENGTH)`, `@Matches` a letter or digit (`/[\p{L}\p{N}]/u`); documented with
  its `maxLength`.
- `searchKeys(q: string): string[]` in `search-key.ts`: `q` split on white space, each word
  `normalize('NFD')`, stripped of all but `\p{L}\p{N}`, lower-cased; empty words dropped. The twin of
  `search_key`.
- `TransportFilters` gains `q?: string`; the service's `where`, shared by the count and the page,
  gains `AND: searchKeys(q).map((key) => ({ search_text: { contains: key } }))` when `q` is set.

- [ ] **Step 1: Failing tests.** `search-key.spec.ts`: `Carlos García` → `['carlos', 'garcia']`;
  ` VX-658-cs ` → `['vx658cs']`; `muller  SCHWABING` → `['muller', 'schwabing']`; `- %` → `[]`. In
  `transports.e2e-spec.ts`, every expectation drawn from the seed's rows, never counted by hand:
  `finds a transport by a fragment of its id or plate, separators and case aside` (`trp-001`,
  `vx658`, `658-CS`); `finds transports by a driver or a place, accents aside` (`garcia` and
  `García` answer the same rows, each holding `garcia` once folded; `hauptbahnhof`); `matches every
  word, in any order` (`muller schwabing`); `never matches a word across two fields` (`csbilbao`:
  `200 []`, total 0, no `Link`); `combines the search with a filter, a sort and the pages` (the
  `Link` keeps `q`; every page's rows match); `rejects a blank, a sign-only, an over-long or a
  repeated q with 400` (`q=`, `q=%20`, `q=%25`, `q=_`, `q=-`, 65 characters, `q=a&q=b`);
  `keeps search_text out of every response`. In `openapi.e2e-spec.ts`: `q` with its `maxLength`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Write the migration by hand (`npx prisma migrate dev --create-only` against a
  scratch database, never the compose one, then the SQL above). Apply it, copy the expression from
  `npx prisma db pull --print` into the schema, and check `npx prisma migrate diff
  --from-config-datasource --to-schema prisma/schema.prisma --script` prints an empty migration:
  declared without the expression, Prisma wants to drop a default. Then the DTO, `searchKeys`, the
  service. The seed is unchanged and never writes the column.
- [ ] **Step 4:** PASS, with lint and typecheck. `EXPLAIN (ANALYZE)` on a million rows (built in a
  scratch database with `generate_series`, the indexes in place): the first page and the total of
  `q=658` and of `q=a`, through the trigram index or not; the figures go into design §5.2, and if a
  word under three characters is slow, a §15 row says how slow and what would bound it. Commit
  `feat(db): search transports by a column postgres writes` (migration and schema) and
  `feat(transports): search the list by id, plate, place or driver`.
- [ ] **Step 5:** `docs/api.md`: `q` in the endpoint table and the list's parameters, one `curl`
  example; design §5.2 figures. Commit `docs: describe the search on the api`.

### Task 14.2: The search field

**Files:** Create `web/src/shared/ui/SearchField.tsx` (+ CSS Module),
`web/src/shared/types/searchFieldProps.ts`, `web/src/features/transports/helpers/searchTerm.ts`
(+ test); modify `web/src/shared/ui/ui.constants.ts` (`SEARCH_DEBOUNCE_MS = 300`),
`features/transports/transports.constants.ts` (`SEARCH_MAX_LENGTH = 64`, `SEARCHABLE =
/[\p{L}\p{N}]/u`, the API's mirrors, D1), `transports.copy.ts`, `types/transportFilters.ts`,
`types/filterBarProps.ts`, `helpers/parseListView.ts`, `helpers/listViewSearch.ts`,
`helpers/isFiltered.ts` (their tests), `hooks/useTransportsSearch.ts`,
`components/FilterBar.tsx` (+ CSS Module), `components/TransportsPage.tsx`,
`components/TransportsPage.test.tsx`; the README's app section.

**Interfaces:**
- `TransportFilters` gains `q?: string`, so `TransportQuery`, `toSearchParams`, `transportKeys` and
  the API call carry it with no change of their own.
- `searchTerm(text: string | null | undefined): string | undefined`: trimmed, or `undefined` when
  blank, without a letter or digit (`SEARCHABLE`) or longer than `SEARCH_MAX_LENGTH`.
- `parseListView` reads `q` through `searchTerm`; `listViewSearch` writes it first (`q`, `status`,
  `country`, `sort`, `order`); `isFiltered` counts it.
- `useTransportsSearch()` gains `setSearch(q: string | undefined): void`: nothing when `q` equals
  the URL's; else the view with that search, with `{ replace: true }` when the URL already holds
  one.
- `SearchField({ label, placeholder, value, onSearch, maxLength })`, `value: string` the search in
  force, `onSearch: (text: string) => void`: React Aria's `SearchField`, `Input` and clear `Button`
  in `TextField`'s look (a `MagnifyingGlass` icon, the clear button at the end). The typed text is
  its own state, set to `value` while rendering when `value` changes and `text.trim() !== value`.
  An effect on `[text, value]` starts a `SEARCH_DEBOUNCE_MS` timer when `text.trim() !== value`
  and calls `onSearch(text)` through `useEffectEvent`; Enter (`onSubmit`), the clear button and
  Escape (`onClear`) call it at once. The input carries `maxLength`, `enterKeyHint="search"`,
  `autoComplete="off"`, `spellCheck={false}`.
- `FilterBar`'s root is a `<search>` element; the field comes first, `onSearch` passing
  `searchTerm(text)` to its new prop `onSearch: (q: string | undefined) => void`, which
  `TransportsPage` wires to `setSearch`. Reset still sends `{}`.
- `TransportsPage`: a visually hidden `role="status"`, rendered empty, says
  `TRANSPORTS_COPY.matches(total)` once the page of a search has arrived (not placeholder data):
  `1 transport matches.`, `12 transports match.`, `No transports match.`.
- Copy: `search: 'Search'`, `searchPlaceholder: 'ID, plate, driver or place'`, `matches`.

- [ ] **Step 1: Failing tests.** `searchTerm.test.ts`: ` garcia ` → `garcia`; `''`, `'   '`,
  `'%'`, `'-'`, 65 characters, `null` → `undefined`. `parseListView`, `listViewSearch`,
  `isFiltered`: `q` read, written first, counted; an invalid `q` reads as none. In
  `TransportsPage.test.tsx`, with fake timers driving `userEvent`: `searches once the typing
  pauses` (no request with `q` before 300 ms, then one, `?q=munich` in the URL); `asks once for a
  word typed in one go`; `searches at once on Enter`; `removes the search with the clear button and
  with Escape`; `keeps a filter changed while the search waits`; `leaves the search in one step
  with Back, the field following`; `clears the search with Reset`; `reads the search of a shared
  link` (`?q=garcia`: the field says it, the request carries it); `keeps a space typed between two
  words`; `announces how many transports match`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implement. No Playwright flow is added (the two flows stay the happy path and the
  critical one).
- [ ] **Step 4:** PASS, with lint, typecheck and build. Commit
  `feat(web): search the transports as you type`.
- [ ] **Step 5:** README: the app section's **Search** bullet (what it finds, as you type, Back,
  shared links). Commit `docs: describe the search field`.

### Task 14.3: Join, pull request, merge (controller)

- [ ] **Step 1:** Cherry-pick 14.2's commits onto `feat/14-search` after 14.1's; the roadmap's row
  14 (✅, the pull request) and "eighteen blocks"; lint, typecheck and tests of both apps; push.
- [ ] **Step 2 (the candidate's call during the block):** the README drawn, not told (design §10):
  its diagrams kept with two sentences each, the API, the full stories, development and tests,
  deployment, the structure and the roadmap moved to `docs/`, each page linked from it. Commit
  `docs: keep the readme short and move the details to docs`.
- [ ] **Step 3:** `gh pr create` per the Execution protocol, one pull request for the block; CI
  green (`api`, `web`, `flows`, `terraform`), no unresolved review thread; merge with "Rebase and
  merge".
