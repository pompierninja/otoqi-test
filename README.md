<div align="center">

<img src=".github/assets/logo.svg" width="96" height="96" alt="Mini OTOQI logo">

# Mini OTOQI

_The transport list OTOQI's ops teams watch every day, behind a secure login:
filter it by status and country, and, as an admin, update a transport right from the list._

[![CI](https://github.com/pompierninja/otoqi-test/actions/workflows/ci.yml/badge.svg)](https://github.com/pompierninja/otoqi-test/actions/workflows/ci.yml)
![Node 24](https://img.shields.io/badge/Node-24-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![NestJS 12](https://img.shields.io/badge/NestJS-12-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![Prisma 7](https://img.shields.io/badge/Prisma-7-2D3748?style=flat-square&logo=prisma&logoColor=white)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vitest](https://img.shields.io/badge/tested_with-Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)

[Design](docs/superpowers/specs/2026-12-14-mini-otoqi-design.md) ·
[Implementation plan](docs/superpowers/plans/2026-12-14-mini-otoqi.md) ·
[How it is built with Claude](AI_WORKFLOW.md)

</div>

---

## Live

|  |  |
|---|---|
| **Web app** | <https://otoqi-test.netlify.app> |
| **API base URL** | `https://otoqi-test.netlify.app/api/v1` |
| **API reference** | <https://otoqi-test.netlify.app/api/docs> (Swagger UI), the OpenAPI document at [`/api/docs-json`](https://otoqi-test.netlify.app/api/docs-json) |

Sign in with one of the brief's two accounts:

| Email | Password | Role |
|---|---|---|
| `admin@otoqi.com` | `Admin2024!` | admin: reads the list and updates statuses |
| `viewer@otoqi.com` | `Viewer2024!` | viewer: reads the list |

A browser profile holds one signed-in user, since the session lives in its cookie: use a private
window for the second account.

<p align="center">
  <img src="docs/screenshots/09b/login-idle-1280.webp" width="32%" alt="The sign-in card: the OTOQI wordmark, Welcome back, email and password fields, a red Sign in button">
  <img src="docs/screenshots/09b/list-admin-scrolled-1280.webp" width="32%" alt="The admin's transport list: 230 transports, each status a select worn as its badge">
  <img src="docs/screenshots/09b/combobox-open-1280.webp" width="32%" alt="The country filter open as a searchable list, each country with its flag">
</p>
<p align="center"><sub>Sign-in, the admin's list, the country filter open. Taken at block 9b, before the
table gained flags, avatars and copy buttons; every state, at 1280px and 390px, is in
<a href="docs/screenshots/09b">docs/screenshots/09b</a>.</sub></p>

## At a glance

|  |  |
|---|---|
| **Two roles, one matrix** | Viewers read; admins also update statuses. Routes check permissions, never role names: a new right is one line, a new role one migration and one line. |
| **Sessions you can revoke** | A one-hour JWT bound to a session row, and a rotating refresh token in an httpOnly cookie. The API reads the session and its user's role on every request: a logout, a replayed refresh token or a demotion applies at the next request. |
| **Paged on the server** | Keyset pages of 50, up to 100, sorted by any column. The body stays the brief's array; the total and the next page travel in `X-Total-Count` and `Link`. |
| **The brief's contract, versioned** | Every endpoint lives under `/api/v1`, with the brief's payloads, status codes and error bodies. |
| **Built to be read** | Small blocks, one pull request each after the first commit, tests at every level, every choice recorded with the alternative it beat. |

## The app

Signed in, you land on the transport list, its total in the title:

- **Filter** by status and country: type to narrow either list, or pick from it, each country with
  its flag and each status with its badge. "All" clears one filter, "Reset" both.
- **Sort** by any column, both ways, from its header. The API sorts, and the list starts in
  scheduled order.
- **Page** through it fifty transports at a time, with Previous and Next. A new filter or sort
  starts again from the first page.
- **Read** each row at a glance: the driver after a grey initials avatar, the country after its
  flag, the date in your own time zone with its abbreviation (`18 May 2025 10:00 CEST` in Paris).
- **Copy** a transport's ID or plate in one click: the button shows on hover, or always on a touch
  screen, and confirms the copy.
- **Statuses:** the viewer sees a coloured badge. The admin gets a select instead, and a change
  shows on its row once the API has saved it and the list has been read again: a brief check, the
  row lighting up, and an announcement for screen readers. A failed change says why on the row.
- **Feedback:** skeleton rows while the list first loads, a way to reset the filters when nothing
  matches, an alert with Retry when the API fails, and a notice on the login page when a session
  has ended.
- **Freshness:** the list is read again every 30 seconds, so a second window sees a change
  without a reload.

## Architecture

```mermaid
flowchart LR
  user(["Ops user"]) --> web

  subgraph netlify ["Netlify"]
    web["`React SPA · Vite
    TanStack Query`"]
  end

  subgraph gcp ["Google Cloud · europe-west1"]
    api["`NestJS API
    Cloud Run
    scales to zero`"]
    job["`Release job
    migrate · seed`"]
    db[("`PostgreSQL 17
    Cloud SQL`")]
    secrets[["Secret Manager"]]
    registry[["Artifact Registry"]]
  end

  ci["`GitHub Actions
  keyless · WIF`"]

  web -- "/api/* · same origin" --> api
  api -- "Prisma · pool of 3" --> db
  job --> db
  secrets -. "JWT secret · DB password" .-> api
  secrets -. "DB password" .-> job
  ci -- "1 · image" --> registry
  ci -- "2 · migrations" --> job
  ci -- "3 · new revision" --> api

  classDef brand fill:#e62319,stroke:#a31912,color:#ffffff,stroke-width:2px
  classDef dark fill:#191919,stroke:#191919,color:#ffffff
  classDef soft fill:#fafafa,stroke:#e5e5e5,color:#191919
  class api brand
  class db dark
  class web,job,secrets,registry,ci soft
```

The browser only ever talks to its own origin: Netlify serves the app and forwards `/api/*` to the
API, so the refresh cookie stays first-party and the API needs no CORS. Migrations and the seed run
in a release job before a new revision takes traffic, never at boot. The API and the job reach
Cloud SQL through Cloud Run's built-in connector, a Unix socket that IAM authorises: the database
admits no other network.

## A request, end to end

```mermaid
flowchart LR
  req(["Request"]) --> mw["`helmet
  no-store
  JSON only`"]
  mw --> auth("AuthGuard")
  auth --> perm("PermissionsGuard")
  perm --> pipe("ValidationPipe")
  pipe --> handler["`Controller
  Service
  Prisma`"]
  handler --> ok(["200"])

  auth -. "no JWT, or session ended" .-> e401["401"]
  perm -. "permission not granted" .-> e403["403"]
  pipe -. "not a whitelisted DTO" .-> e400["400"]

  classDef brand fill:#e62319,stroke:#a31912,color:#ffffff
  classDef soft fill:#fafafa,stroke:#e5e5e5,color:#191919
  classDef err fill:#facdcd,stroke:#a31912,color:#a31912
  class auth,perm,pipe brand
  class mw,handler soft
  class e401,e403,e400 err
```

Every route is protected unless it says `@Public()`, and every protected route must name its
[permission](#permissions): a forgotten decorator answers 403, not 200. Guards run before
validation, so a viewer never learns what a valid body looks like. The login route adds one guard
of its own after these two, its throttle, which answers 429. Every error, whatever its source,
answers [one shape](#errors):

```json
{ "error": "Forbidden — admin role required" }
```

## Authentication

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant A as API
  participant D as PostgreSQL

  rect rgba(230, 35, 25, 0.08)
  Note over B,D: Sign in
  B->>A: POST /api/v1/auth/login
  A->>D: find the user · verify argon2id
  A->>D: create a session (refresh hash, 12 h)
  A-->>B: token (1 h, kept in memory) + httpOnly refresh cookie
  end

  rect rgba(25, 25, 25, 0.05)
  Note over B,D: Call the API
  B->>A: GET /api/v1/transports · Bearer token
  A->>D: the token's session, if live, with its user's role now
  A->>A: does that role grant transports:read?
  A-->>B: 200 · one page of transports
  end

  rect rgba(230, 35, 25, 0.08)
  Note over B,D: One hour later, refresh
  B->>A: POST /api/v1/auth/refresh · cookie
  A->>D: compare-and-set the refresh hash
  A-->>B: new token + rotated cookie
  end
```

Passwords are hashed with argon2id at OWASP's minimum (19 MiB, 2 passes, 1 lane), and a login is
throttled to 10 attempts a minute per client address and account. The token says which session it
belongs to; the guard reads that session and its user in one statement, so the database, not the
token, says who you are and which role you hold. A demoted admin loses the update at the next
request, with the same token. The token's `user_id` and `role` claims are the brief's, and inform
only.

A refresh secret that is not the current one, however old, revokes its session: the client or a
thief holds a copy, and both lose access at their next request. Trade-offs are in the
[design](docs/superpowers/specs/2026-12-14-mini-otoqi-design.md#54-authentication).

In the browser, the access token lives in memory only, never in `localStorage`. A reload loses it,
and one refresh at boot restores the session before anything is drawn, so a signed-in user never
sees the login page. A 401 triggers one refresh, then one retry. Requests in one tab share that
refresh, and a [Web Lock](https://developer.mozilla.org/docs/Web/API/Web_Locks_API) queues the
other tabs, so a refresh secret is never presented twice. Logging out returns to the login page
only once the API has ended the session.

## Paging

```mermaid
sequenceDiagram
  autonumber
  participant C as Client
  participant A as API
  participant D as PostgreSQL

  C->>A: GET /api/v1/transports?country=FR&limit=20
  A->>D: one snapshot, the total and 21 rows in order
  A-->>C: 200 · 20 rows · X-Total-Count · Link to the next page
  C->>A: GET the Link target, the same query with a cursor
  A->>D: the rows strictly after the cursor's sort value and id
  A-->>C: 200 · the next 20 · a Link until the last page
```

The cursor is a position, the last row's sort value and id, not an offset: a page starts strictly
after it, read from an index, so a deep page costs what the first does, and a status changed in
between never skips or repeats a row. The one extra row says whether a page follows. The total
and the page come from one repeatable-read snapshot, so they agree. The paging itself is no list's:
the API keeps it in `common/pagination` and the web app in `shared/pagination`, and a second list
would declare only its filters, its sort fields and its query.

## Data model

```mermaid
erDiagram
  users ||--o{ sessions : "signs in"

  users {
    uuid id PK
    text email UK
    text password_hash "argon2id"
    Role role "admin · viewer"
  }

  sessions {
    uuid id PK
    uuid user_id FK
    bytea refresh_hash "SHA-256 of the current secret"
    timestamptz expires_at "12 h after login"
    timestamptz revoked_at "set on logout or reuse"
  }

  transports {
    text id PK "TRP-001"
    text vehicle_plate
    text from_location
    text to_location
    text driver_name
    TransportStatus status "Start · inGoing · Finish · atRisk"
    timestamptz scheduled_at
    Country country "FR · DE · IT · ES"
  }
```

One row per login holds the session; the transports are the brief's 230, seeded idempotently.
Three indexes serve the list's default order: `(scheduled_at, id)` alone, and behind `status` and
behind `country`. The schema lives in [`api/prisma/schema.prisma`](api/prisma/schema.prisma), and
every migration is plain SQL reviewed before it is committed.

## Stack

| Layer | Choice | Why |
|---|---|---|
| API | NestJS 12, ES modules, Express 5 | modules, guards and pipes give auth, permissions and validation clear homes |
| Data | PostgreSQL 17, Prisma 7 | one readable schema for tables, enums and types; reviewed SQL migrations |
| Auth | JWT HS256, argon2id, rotating refresh cookie | revocable sessions without new infrastructure |
| Web | React 19, Vite 8, TanStack Query, CSS Modules on OTOQI's colour tokens, DM Sans, Phosphor icons, React Aria Components | two screens; server state is the only hard state; an accessible combobox for the filters |
| Tests | Vitest, supertest, Testcontainers, MSW, Playwright | the real app against a real Postgres, the real UI in a real browser |
| Infra | Cloud Run, Cloud SQL, Secret Manager, Artifact Registry, Terraform, Netlify | scale to zero, migrations before traffic, infrastructure reviewable and destroyable |
| CI/CD | GitHub Actions, Workload Identity Federation | checks on every pull request, deploys with no long-lived key |

## Quick start

You need Docker.

```bash
docker compose up --build --wait      # Postgres, its migrations and seed, the API, then the web app
```

Open <http://localhost:8080> in Chrome or Firefox and sign in with one of the
[demo accounts](#live). Safari does not keep a `Secure` cookie on `http://localhost`, so a reload
there signs you out.

```mermaid
flowchart LR
  browser(["Browser"]) -- "localhost:8080" --> web["`web
  vite preview`"]
  web -- "/api" --> api["`api
  NestJS · :3000`"]
  api --> db[("`db
  PostgreSQL 17
  :5434`")]
  release["`release
  migrate · seed`"] --> db
```

Each service waits for the one it needs: `release` for a healthy `db`, `api` for `release` to
finish successfully, `web` for a healthy `api`; `--wait` returns once the whole stack is up. The API
answers on <http://localhost:3000/api/v1>, its reference on <http://localhost:3000/api/docs>.
`docker compose down -v` stops everything and deletes the data.

## Development

To work on the code, run the API and the web app on your machine. You need Node 24 (`.nvmrc`), npm
and Docker.

```bash
nvm use
cp api/.env.example api/.env
openssl rand -base64 32               # paste the output as JWT_SECRET in api/.env
docker compose up --build release     # Postgres on 127.0.0.1:5434, migrated and seeded; it keeps running
cd api
npm ci
npx prisma generate                   # the typed client, in src/generated (not committed)
npm run start:dev                     # http://localhost:3000/api/v1
```

The release step applies the migrations, then seeds the brief's two accounts and its 230
transports. It is idempotent: run it again and nothing changes, an admin's status update included.
The API refuses to start when a variable is missing, its secret is weak or the database does not
answer. `docker compose down -v` stops Postgres and deletes its data. Build the API image with
`docker build -t otoqi-api api`.

With the API running, start the web app in another terminal:

```bash
cd web
npm ci
npm run dev                           # http://localhost:5173, /api forwarded to the API
```

Vite forwards `/api` to `http://localhost:3000`; set `API_PROXY_TARGET` to point it elsewhere.
Open <http://localhost:5173> in Chrome or Firefox and sign in with one of the
[demo accounts](#live).

<details>
<summary><b>Changing the schema</b></summary>

In `api/`:

```bash
npx prisma migrate dev --name <change>   # write the SQL migration of a schema change and apply it
npx prisma generate                      # after pulling a schema change
```

Review the generated `prisma/migrations/*/migration.sql` before committing it.

</details>

## Tests

One command per level:

| Level | In | Command | Tests | What runs |
|---|---|---|---:|---|
| API unit | `api/` | `npm test` | 54 | Vitest on the pure functions: the environment check, the database URL, the 403 message, the permission matrix, the CSV parsing, the cursor and its sort values, the keyset condition, the next link |
| API e2e | `api/` | `npm run test:e2e` | 124 | the real app over HTTP with supertest, on a migrated and seeded Postgres that Testcontainers starts |
| Web | `web/` | `npm test` | 102 | Vitest in jsdom: Testing Library drives the pages, MSW stands in for the API |
| Browser flows | `web/` | `npm run e2e` | 2 | Playwright drives Chromium through the main flows, on the compose stack |

The e2e suite needs Docker running. The browser flows need the [compose stack](#quick-start)
running, and Chromium installed once with `npx playwright install chromium`. They cover the happy
path and the critical case: an admin filters, changes a status and keeps it across a reload, then a
viewer gets badges and no select. The admin's flow puts the status back, so they rerun on the same
data. The web tests run in the Europe/Paris time zone, whatever the machine's, so the dates they
check read the same everywhere.

The static checks, in `api/` and in `web/`:

```bash
npm run lint        # ESLint with typed rules (and React hooks rules in web/), then Prettier
npm run typecheck   # tsc: in web/, the app, the Vite config and the browser flows
npm run build       # web/ only: the static bundle, in dist/
```

In `infra/`, with Terraform 1.15:

```bash
terraform fmt -check -recursive   # formatting
terraform init -backend=false     # the providers of the lock file, without the state
terraform validate                # the configuration holds together
```

CI runs all of it on every pull request and every push to `main`, in four jobs:
[`ci.yml`](.github/workflows/ci.yml)'s `api` (generate the Prisma client, lint, typecheck, unit,
e2e), `web` (lint, typecheck, tests, build), `flows` (`docker compose up --build --wait`, which also
builds both images and runs the release job, then Playwright) and `terraform` (the three commands
above, refusing providers the lock file does not list).

## API

Base URL: `/api/v1`. The reference is built from the code: Swagger UI at
<http://localhost:3000/api/docs> on the local API and <https://otoqi-test.netlify.app/api/docs>
deployed, its OpenAPI document at `/api/docs-json`. An e2e test fails when a route, a security
scheme or the list's two headers go missing from it.

| Method | Path | Access | Success | Errors |
|---|---|---|---|---|
| `POST` | `/auth/login` | public, throttled | `200` `{ token, role, expires_in, permissions }` + cookie | `400` `401` `429` |
| `POST` | `/auth/refresh` | refresh cookie | `200` the same body + rotated cookie | `401` |
| `POST` | `/auth/logout` | refresh cookie | `204` | |
| `GET` | `/transports?status=&country=&sort=&order=&limit=&cursor=` | `transports:read` | `200` one page of transports; `X-Total-Count` and `Link` headers | `400` `401` `403` |
| `PATCH` | `/transports/:id` | `transports:update-status` | `200` the updated transport | `400` `401` `403` `404` |

A transport has the dataset's eight fields. `status` is one of `Start`, `inGoing`, `Finish`,
`atRisk`; `country` one of `FR`, `DE`, `IT`, `ES`. A `PATCH` body is exactly `{ "status": … }`.

```json
{
  "id": "TRP-001",
  "vehicle_plate": "VX-658-CS",
  "from_location": "Bilbao Casco Viejo",
  "to_location": "Getxo",
  "driver_name": "Carlos García",
  "status": "Start",
  "scheduled_at": "2025-05-18T08:00:00.000Z",
  "country": "ES"
}
```

### Pagination

The list comes one page at a time. Every parameter is optional, and they combine:

| Parameter | Values | Default |
|---|---|---|
| `status`, `country` | the filters, values above | all transports |
| `sort` | any of the eight fields | `scheduled_at` |
| `order` | `asc`, `desc` | `asc` |
| `limit` | 1 to 100 | 50 |
| `cursor` | opaque: copy it from the `Link` header | the first page |

The body is the page, an array as the brief has it. Two headers carry the rest:

| Header | Value |
|---|---|
| `X-Total-Count` | how many transports match the filters, the same on every page |
| `Link` | `</api/v1/transports?…&cursor=…>; rel="next"`: the same request with the next cursor, as a root-relative path, so it follows on the origin you called; absent on the last page |

`id` breaks ties; names sort as a reader expects, accents included; statuses and countries sort in
the order above. A bad value answers 400, a malformed cursor `400 {"error":"Invalid cursor"}`.

### Permissions

| Permission | viewer | admin |
|---|:---:|:---:|
| `transports:read` | ✓ | ✓ |
| `transports:update-status` |  | ✓ |

Roles are data on the user; what a role may do is this matrix, in code. A route asks
`@RequirePermission(Permission.TransportsUpdateStatus)`, the web app asks `useCan(...)`, and the
403 message names the roles the matrix allows.

### Errors

Every error answers `{ "error": "<message>" }`:

| Status | Message | When |
|---|---|---|
| `400` | what is wrong: the JSON parser's message, the validation messages joined by `; `, or `Invalid cursor` | a malformed body, an unknown field or parameter, a value out of range, a cursor that does not read |
| `401` | `Invalid credentials` | a login with a wrong email or password, the same for both |
| `401` | `Unauthorized` | no token, an expired or forged one, an ended session, a refresh that fails |
| `403` | `Forbidden — admin role required` | a viewer's status update, even with an invalid body |
| `404` | `Transport not found` | an unknown id |
| `429` | `Too many requests`, with `Retry-After` | the 11th login in a minute from one address for one account |
| `500` | `Internal server error` | anything else, logged, never a stack trace |

### Try it with curl

A cookie jar keeps the refresh token as a browser would: `-c` stores what the API sets, `-b` sends
it back. `jq` keeps the access token from the login's body, and the transport calls send it as
`Authorization: Bearer <token>`.

```bash
ORIGIN=http://localhost:3000   # or the deployed site, https://otoqi-test.netlify.app
API=$ORIGIN/api/v1

# Log in: the refresh cookie in the jar, the access token in $TOKEN
TOKEN=$(curl -s -c cookies.txt -H 'Content-Type: application/json' \
  -d '{"email":"admin@otoqi.com","password":"Admin2024!"}' "$API/auth/login" | jq -r .token)

# List the transports at risk in France; each filter is optional
curl -H "Authorization: Bearer $TOKEN" "$API/transports?status=atRisk&country=FR"

# One page of 20 French transports by driver name; -i shows the total and the next page
curl -i -H "Authorization: Bearer $TOKEN" "$API/transports?country=FR&sort=driver_name&limit=20"

# Follow the Link header to the next page: a path on the same origin
NEXT=$(curl -s -o /dev/null -D - -H "Authorization: Bearer $TOKEN" \
  "$API/transports?country=FR&sort=driver_name&limit=20" | sed -nE 's/^[Ll]ink: <([^>]+)>.*/\1/p')
curl -i -H "Authorization: Bearer $TOKEN" "$ORIGIN$NEXT"

# Update a transport's status, as the admin: 200 and the updated transport
curl -X PATCH -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"status":"Finish"}' "$API/transports/TRP-001"

# Refresh: the jar sends the cookie and stores the rotated one
curl -b cookies.txt -c cookies.txt -X POST "$API/auth/refresh"

# Log out: 204, the session ends and the jar drops the cookie
curl -b cookies.txt -c cookies.txt -X POST -w '%{http_code}\n' "$API/auth/logout"
```

The paged call answers, among its headers:

```http
HTTP/1.1 200 OK
X-Total-Count: 72
Link: </api/v1/transports?country=FR&sort=driver_name&limit=20&cursor=eyJ2YWx1ZSI6IkVtbWEgRHVyYW5kIiwiaWQiOiJUUlAtMjEwIn0>; rel="next"
```

Logged in as the viewer, the same update answers `403 {"error":"Forbidden — admin role required"}`;
an unknown id answers `404 {"error":"Transport not found"}`. The cookie is `Secure`, so curl keeps
it over HTTPS, and over plain HTTP on `localhost` only. Send a refresh cookie that was already
rotated and the session ends: its access token stops working too. The deployed site holds shared
demo data: an update made there shows for everyone.

## Deploy

The API runs on Cloud Run in a GCP project of its own, described by Terraform in
[`infra/`](infra/), one file per concern, and the web app on Netlify. Every push to `main` deploys
both.

### First time

Done once by hand, outside Terraform:
- the project `otoqi-demo-be7422`, with billing linked;
- the state bucket `otoqi-demo-be7422-tfstate` in `europe-west1`, versioned, with uniform access
  and public access prevention, readable by the project's owners only: the state holds the
  generated secrets;
- a 10 EUR/month budget alert on the billing account.

Then, with Terraform 1.15 and the credentials of a project owner
(`gcloud auth application-default login`):

```bash
cd infra
cp terraform.tfvars.example terraform.tfvars   # the project, the region, the repository's name and ids
terraform init
terraform apply
```

The apply enables the APIs it needs, then creates the Cloud SQL instance (several minutes), the two
secrets, the image registry, the runtime, release and deployer accounts, the federation that lets
this repository's deploy workflow, run by a push to `main`, act as the deployer, and the `otoqi-api`
service and `otoqi-release` job, each running as its own account. Both start on Google's sample
image until CI deploys the API's.

The deploy job reads five values. They are repository variables, not secrets: federation needs no
key. From `infra/`:

```bash
gh variable set GCP_PROJECT_ID --body otoqi-demo-be7422
gh variable set GCP_REGION --body europe-west1
gh variable set GCP_WORKLOAD_IDENTITY_PROVIDER --body "$(terraform output -raw workload_identity_provider)"
gh variable set GCP_DEPLOYER_SERVICE_ACCOUNT --body "$(terraform output -raw deployer_service_account)"
gh variable set GCP_REGISTRY --body "$(terraform output -raw registry)"
```

`terraform output -raw service_url` gives the service's URL. It goes, as is, into the `/api/*`
redirect of [`netlify.toml`](netlify.toml), since Netlify does not expand variables in redirects.
`terraform output` also names the service and the job, the runtime and release accounts and the
Cloud SQL connection.

Last, the Netlify site `otoqi-test` is linked to this repository, with deploy previews turned off in
its settings: a pull request's preview would serve unreviewed code in front of the production API,
and `netlify.toml` cannot forbid it, since each pull request brings its own copy of that file.

On demo day, `terraform apply -var api_min_instances=1` keeps one instance warm, so the first
request meets no cold start; a plain `terraform apply` scales back to zero afterwards.

### Every push to `main`

Once the `api`, `web`, `flows` and `terraform` checks pass, the `deploy` job of
[`ci.yml`](.github/workflows/ci.yml) signs in as the deployer through federation, then:
1. builds the API's image for `linux/amd64`, tags it with the commit's SHA and pushes it to the
   registry;
2. points the `otoqi-release` job at that image and runs it to the end: migrations, then the seed;
3. only then rolls the `otoqi-api` service out to the same image; the new revision takes the
   traffic once it has started.

A failed check or release stops the deploy, and the service keeps its current revision. Deploys
never run in parallel and are never cancelled midway; a merge that lands while one runs waits, and
a newer one replaces it in the queue, which is harmless since each image holds every earlier
change. A pull request never deploys: the federation admits only `ci.yml` run by a push to `main`,
so no other workflow, and no manual or scheduled run, can take the deployer's identity.

Netlify builds the web app on its own, with no token in GitHub: in `web/`, the typecheck, the tests
and the build, then it publishes `dist/` and forwards `/api/*` to the service, as
[`netlify.toml`](netlify.toml) says. So the web app can go live a few minutes before the API it
calls, and a change to the contract ships in two steps (expand, then contract): the API first
accepts and sends both forms, the web app moves, then the old form goes. The files Netlify serves
carry a `'self'`-only Content Security Policy, whose styles also admit, by its hash, the one
stylesheet React Aria injects; the API's responses keep the headers the API sets.

### Rollback

With a project owner's credentials, send the traffic back to an earlier revision:

```bash
gcloud run revisions list --service otoqi-api --region europe-west1 --project otoqi-demo-be7422
gcloud run services update-traffic otoqi-api --to-revisions <revision>=100 \
  --region europe-west1 --project otoqi-demo-be7422
```

The traffic then stays on that revision, and later deploys add revisions without serving them:
`--to-latest` in place of `--to-revisions` hands it back to the newest. A rollback does not undo a
migration: the earlier revision runs on the current schema. The registry keeps the five most recent
images, so only the last few revisions can still start.

### Teardown

```bash
cd infra
terraform destroy
gcloud projects delete otoqi-demo-be7422   # the state bucket goes with the project
```

## Project structure

```
api/                          NestJS API
├── prisma/                   schema and reviewed SQL migrations
├── test/                     e2e suites over HTTP, on a Testcontainers Postgres
└── src/
    ├── app.constants.ts      the app-wide constants: /api/v1, the reference's paths
    ├── config/               environment validated at boot
    ├── common/               what no feature owns: errors, the error filter, @Public(), time units
    │   └── pagination/       keyset paging any list reuses: cursor, condition, Link, headers, PageQuery
    ├── database/             the connection alone: Prisma service, connection URL
    ├── seed/                 the release job's data: the demo accounts and the 230 transports' CSV
    └── modules/
        ├── auth/             who you are: login, sessions, refresh, AuthGuard, the login throttle
        ├── authorization/    what you may do: the permission matrix, @RequirePermission, its guard
        └── transports/       the list and the status update
web/                          React app
├── e2e/                      Playwright flows, run on the compose stack
└── src/
    ├── app/                  the root: restores the session at boot, then the login page or the shell
    ├── features/
    │   ├── auth/             sign-in, the session in memory and its refresh, useCan
    │   └── transports/       the list, its filters, sort and pages, the status select
    ├── shared/               what no feature owns
    │   ├── api/              the HTTP client; knows nothing of auth
    │   ├── pagination/       what any paged list needs: readPage, useCursorStack, Pagination
    │   ├── ui/               the controls: Button, ComboBox, Alert, Avatar, CopyableText…
    │   └── styles/           tokens.css (OTOQI's colours), base.css
    └── test/                 the Vitest setup and the MSW server
infra/                        Terraform: Cloud Run, Cloud SQL, secrets, registry, keyless CI
docs/
├── superpowers/              the design and the implementation plan
└── screenshots/09b/          every state of the web app, at 1280px and 390px
docker-compose.yml            the whole stack: db, release, api, web
netlify.toml                  Netlify: the web app's build, the /api proxy, the security headers
```

Every part of a kind is laid out the same way, so a file's place says what it holds. A Nest module
keeps `dto/`, `guards/`, `decorators/` and `types/`; a web feature, and `shared/pagination`, keep
`api/`, `hooks/`, `components/`, `helpers/` and `types/`:

```
web/src/features/transports/
├── transports.constants.ts   the constants more than one file reads: APP_LOCALE, REFETCH_INTERVAL_MS, STATUS_TONE
├── transports.copy.ts        every string the list shows
├── api/                      transportsApi, and transportKeys, the query-key factory
├── hooks/                    useTransports, useUpdateTransportStatus: one query or mutation per file
├── helpers/                  formatScheduledAt, countryName…: pure functions, one per file, unit-tested
├── types/                    Transport, TransportStatus, SortKey…: one type per file
└── components/               TransportsPage, FilterBar, TransportTable, StatusSelect…: they render
```

A type has its own file in `types/`, never inside a service, hook or component. A constant read by
more than one file lives in its owner's `*.constants.ts`, user-facing copy in a `*.copy.ts`, so
neither a magic value nor a string is written twice. The API follows the same rule:
`auth.constants.ts`, `transports.constants.ts`, `pagination.constants.ts`.

## Roadmap

Built in sixteen blocks. Block 0 is the first commit, pushed to `main`; every later block is one
pull request, checked by CI and the main session before it is merged, the risky ones reviewed on
GitHub.

| | Block | | Pull request |
|:---:|:---:|---|:---:|
| ✅ | 0 | Repository | [`f6b6623`](https://github.com/pompierninja/otoqi-test/commit/f6b6623) |
| ✅ | 1 | API skeleton: validated config, uniform errors, CI | [#3](https://github.com/pompierninja/otoqi-test/pull/3) |
| ✅ | 2 | Database: Prisma schema, migrations, Testcontainers | [#6](https://github.com/pompierninja/otoqi-test/pull/6) |
| ✅ | 3 | Seed: the demo accounts and the 230 transports | [#10](https://github.com/pompierninja/otoqi-test/pull/10) |
| ✅ | 4 | Authorization: permission matrix, deny by default | [#12](https://github.com/pompierninja/otoqi-test/pull/12) |
| ✅ | 5 | Authentication: login, sessions, refresh, logout | [#15](https://github.com/pompierninja/otoqi-test/pull/15) |
| ✅ | 5b | API reference: OpenAPI document and Swagger UI | [#16](https://github.com/pompierninja/otoqi-test/pull/16) |
| ✅ | 6 | Transports API: list, filters, status update | [#17](https://github.com/pompierninja/otoqi-test/pull/17) |
| ✅ | 6b | Pagination: keyset cursor, server-side sort, total and next link | [#25](https://github.com/pompierninja/otoqi-test/pull/25) |
| ✅ | 7 | Web skeleton: OTOQI's look, controls, HTTP client | [#18](https://github.com/pompierninja/otoqi-test/pull/18) |
| ✅ | 8 | Web auth: session, refresh, sign-in | [#19](https://github.com/pompierninja/otoqi-test/pull/19) |
| ✅ | 9 | Web transports: list, filters, sort, pages, status update | [#24](https://github.com/pompierninja/otoqi-test/pull/24) |
| ✅ | 9b | Polish: feedback states, searchable filters, motion, responsive, accessibility | [#27](https://github.com/pompierninja/otoqi-test/pull/27) |
| ✅ | 10 | Full stack with Docker Compose, browser tests | [#32](https://github.com/pompierninja/otoqi-test/pull/32) |
| ✅ | 11 | Infrastructure: Terraform for Cloud Run, Cloud SQL and secrets | [#21](https://github.com/pompierninja/otoqi-test/pull/21) |
| ✅ | 12 | Delivery: deploy on every push to `main`, Netlify, first release | [#23](https://github.com/pompierninja/otoqi-test/pull/23) |

Beside the blocks, the fixes of a review of the whole repository and one last feature, each in its
own pull request:

- [#29](https://github.com/pompierninja/otoqi-test/pull/29) **Infrastructure:** the federation
  admits only `ci.yml` run by a push to `main`, and the release job runs as its own account, out of
  the JWT secret's reach.
- [#30](https://github.com/pompierninja/otoqi-test/pull/30) **API:** the login throttle keyed on
  address and account, the standard `Retry-After`, the role read live with the session, keyset
  paging moved to `common/pagination`, the seed in `src/seed/` and checking its CSV, lint failing
  on warnings.
- [#31](https://github.com/pompierninja/otoqi-test/pull/31) **Web:** focus kept on a control while
  it waits, a page's range counted from its rows, paging moved to `shared/pagination`, flags in the
  table, grey initials avatars.
- [#28](https://github.com/pompierninja/otoqi-test/pull/28) **Docs:** every claim matched to the
  record.
- [#33](https://github.com/pompierninja/otoqi-test/pull/33) **Copy buttons** on the transport ID
  and the plate.

## Decisions

Each choice, and the main alternative it beat. The reasons and the costs are in the
[design's decisions](docs/superpowers/specs/2026-12-14-mini-otoqi-design.md#13-decisions-explained).

| | Decision | Instead of |
|---|---|---|
| D1 | Two independent apps, the contract's types mirrored in the web app | an npm workspace with a shared package |
| D2 | A modular monolith on Nest's conventions: feature modules, `common/`, `database/` | a flat `src/`, hexagonal or DDD layers, microservices |
| D3 | PostgreSQL on its own Cloud SQL instance | SQLite or JSON in the container, whose disk is per instance and ephemeral |
| D4 | Prisma: one schema for tables, enums and types, SQL migrations to review | TypeORM, Kysely, Drizzle |
| D5 | An idempotent seed in the release job, `ON CONFLICT DO NOTHING` | data inside a migration, an upserting seed that reverts admin changes |
| D6 | argon2id at 19 MiB, t=2, p=1 | scrypt, bcrypt, PBKDF2 |
| D7 | A one-hour JWT bound to a session read on every request, with its user's role | a stateless token, a deny-list in Redis, RS256 |
| D8 | The session as the refresh token's family: one hash, rotated by compare-and-set | a table of every issued token, a JWT refresh token, the token in `localStorage` |
| D9 | Authentication and authorization apart; roles in data, permissions in a code matrix | role names checked in routes, permission tables, the token's role claim |
| D10 | Login throttle: 10 a minute per client address and account | the address alone, which locked every user behind Netlify out; the email alone |
| D11 | `/api/v1` through Nest's URI versioning | unversioned routes, where a breaking change breaks every client |
| D12 | Keyset pagination and server-side sort, the body still the brief's array | `OFFSET`, Prisma's own cursor, a `{ data, total, next }` envelope, the whole array |
| D13 | A React SPA with Vite, feature folders, TanStack Query, CSS Modules | Next.js, a router, Redux or Zustand, Tailwind, a UI kit |
| D14 | Tests on what runs: real Postgres, HTTP, MSW at the network, a real browser | a mocked ORM, snapshots, coverage targets |
| D15 | Cloud Run with a release job, Terraform, Netlify, one gated workflow with WIF | migrations at boot, deploys from a laptop, a key in GitHub secrets |
| D16 | A public OpenAPI reference generated from the code, with explicit decorators | a hand-written `openapi.yaml`, the README table alone |

## Out of scope

Named on purpose, each with why not now and what we would do: the design's
[§15](docs/superpowers/specs/2026-12-14-mini-otoqi-design.md#15-out-of-scope), as is.

| What | Why not now | What we would do |
|---|---|---|
| A grace window for a lost rotation response | a reload in the milliseconds after the commit is rare and fails safe, to the login page | a short reuse interval for a token whose successor was never used (Auth0, Okta) |
| Telling a failed refresh from an ended session | any failed refresh returns to the login page | a retry state for a 5xx or a network error |
| The client's own address behind the proxy | through Netlify the address is the edge's, so the login budget is in effect per account: anyone can keep one account locked out of the web app a minute at a time, never the others | the client address from Netlify's signed proxy header, or per-account backoff in a shared store |
| A per-client bound on argon2id's CPU | a client that changes the email at every attempt starts a new budget each time; three instances at most cap the cost | a looser second budget per address, or rate limiting at the edge (Cloud Armor) |
| Throttle counters shared across instances | three instances at most | a Redis store for `@nestjs/throttler` |
| An idle timeout | a 12 h session covers a shift | an idle expiry column checked at refresh |
| Pruning ended sessions | one small row per login | a scheduled `DELETE … WHERE expires_at < now()` |
| An admin action to revoke a user's sessions | the statement exists, the brief has no admin UI | an endpoint behind a new permission, and an index on `sessions.user_id` |
| A DML-only database role for the API | one app on its own instance | separate migration and runtime roles |
| Secrets kept out of Terraform state | the state bucket is locked down as a secret store | write-only arguments and ephemeral resources |
| Database resilience | the data is the seed | a regional private-IP instance, backups with point-in-time recovery, deletion protection, connection pooling |
| Fetch Metadata checks | no form-encoded endpoint exists, and `SameSite=Strict` with JSON-only bodies already closes CSRF | add them with the first form endpoint |
| Revocation at scale | one statement per request, two primary-key lookups, is cheap here | a Redis or Memorystore cache of revoked sessions and current roles in front of it |
| A base image pinned by digest | rebuilds should pick up Node's patches without a bot to move the pin | digest pins kept current by Renovate |
| Indexes for the other sort columns | ops read the list by schedule, which is indexed; a page sorted by another column reads and sorts every matching row: instant at 230, 90 ms on a million | an index `(column, id)` per sort the web app offers, and one per filter with it |
| A total that does not count | the count reads every matching row: instant at 230, 59 ms for 250,000 of a million | the planner's estimate, or "more than N" past a cap |
| Push updates | a 30 s refetch suits a demo | server-sent events |
| Concurrent admin edits | the last write wins | a version column, `If-Match`, 412 |
| Other services verifying tokens | one service | asymmetric keys and a JWKS endpoint |
| An audit log of status changes | not in the brief | `changed_by` and `changed_at`, or an events table |
| Drivers as an entity | the brief gives a name only, with no identifier to tell two drivers of the same name apart, and no story touches drivers | a `drivers` table (identity, self-employed status, documents) referenced by `driver_id`, the API still answering `driver_name` through a join; if drivers get an app, they become users with a `driver` role and its permissions |
| SSO for ops staff | two demo accounts | OIDC with OTOQI's identity provider |

## How AI was used

Claude Code wrote most of the code; I owned the decisions, the rules, the scope and every merge.
[AI_WORKFLOW.md](AI_WORKFLOW.md) describes the loop in full.

- **Design first.** Claude drafted the design from the brief; I challenged it section by section,
  then four fresh Claude agents with narrow briefs reviewed it before any code (a general
  challenge, the brief's coverage line by line, security and bugs, over-engineering). I triaged
  every finding.
- **One agent per block.** Each block was implemented by a fresh agent with the design, the rules
  and its tasks, test-first. The main session checked each pull request (CI green, nothing outside
  the block) before handing it to me.
- **Review where the risk is.** I reviewed the risky blocks on GitHub (authentication, sessions,
  the web app's architecture) and left comments there; Claude fixed each one or said why not. Docs
  and mechanical pull requests merged after a skim on green CI.
- **A whole-repository review.** Once the app was deployed and polished, a staff-level review agent
  read the whole repository; its findings were fixed in dedicated pull requests (#28 to #31).
- **My calls**, among others: pagination and sorting on the server, reversing my own first call for
  client-side sorting; one React Query hook per read or write; one file per type; grey avatars,
  since colour means a status in this table; copy buttons on the ID and the plate.

Every AI-assisted commit carries a `Co-Authored-By: Claude` trailer, so the history shows it.
