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
| **API** | `https://otoqi-test.netlify.app/api/v1` |
| **API reference** | <https://otoqi-test.netlify.app/api/docs> |

Sign in with one of the brief's [two accounts](#quick-start), and use a private window for the
second.

## At a glance

|  |  |
|---|---|
| **Two roles, one matrix** | Viewers read; admins also update statuses. Routes check permissions, never role names: a new right is one line, a new role one migration and one line. |
| **Sessions you can revoke** | A one-hour JWT bound to a session row, and a rotating refresh token in an httpOnly cookie: a logout, or a replayed refresh token, ends both at once. |
| **The brief's contract, versioned** | Every endpoint lives under `/api/v1`, with the brief's payloads, status codes and error bodies. |
| **Built to be read** | Small blocks, one pull request each, tests at every level, every choice recorded with the alternative it beat. |

## Architecture

```mermaid
flowchart LR
  user(["👤 Ops user"]) --> web

  subgraph netlify ["Netlify"]
    web["React SPA<br/>Vite · TanStack Query"]
  end

  subgraph gcp ["Google Cloud · europe-west1"]
    api["NestJS API<br/>Cloud Run · scales to zero"]
    job["Release job<br/>migrate · seed"]
    db[("PostgreSQL 17<br/>Cloud SQL")]
    secrets[["Secret Manager"]]
    registry[["Artifact Registry"]]
  end

  ci["GitHub Actions<br/>no key, through WIF"]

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
  req(["Request"]) --> mw["helmet<br/>no-store<br/>JSON only"]
  mw --> auth("AuthGuard")
  auth --> perm("PermissionsGuard")
  perm --> pipe("ValidationPipe")
  pipe --> handler["Controller<br/>Service<br/>Prisma"]
  handler --> ok(["200"])

  auth -. "no JWT, or<br/>session ended" .-> e401["401"]
  perm -. "permission<br/>not granted" .-> e403["403"]
  pipe -. "not a<br/>whitelisted DTO" .-> e400["400"]

  classDef brand fill:#e62319,stroke:#a31912,color:#ffffff
  classDef soft fill:#fafafa,stroke:#e5e5e5,color:#191919
  classDef err fill:#facdcd,stroke:#a31912,color:#a31912
  class auth,perm,pipe brand
  class mw,handler soft
  class e401,e403,e400 err
```

Every route is protected unless it says `@Public()`, and every protected route must name its
permission: a forgotten decorator answers 403, not 200. Guards run before validation, so a viewer
never learns what a valid body looks like. Every error, whatever its source, answers one shape:

```json
{ "error": "Forbidden — admin role required" }
```

## Permissions

| Permission | viewer | admin |
|---|:---:|:---:|
| `transports:read` | ✓ | ✓ |
| `transports:update-status` |  | ✓ |

Roles are data on the user; what a role may do is this matrix, in code. A route asks
`@RequirePermission(Permission.TransportsUpdateStatus)`, the web app asks `useCan(...)`, and the
403 message names the roles the matrix allows.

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
  A->>D: is the token's session still live?
  A-->>B: 200 · the transports
  end

  rect rgba(230, 35, 25, 0.08)
  Note over B,D: One hour later, refresh
  B->>A: POST /api/v1/auth/refresh · cookie
  A->>D: compare-and-set the refresh hash
  A-->>B: new token + rotated cookie
  end
```

A refresh secret that is not the current one, however old, revokes its session: the client or a
thief holds a copy, and both lose access at their next request. Trade-offs are in the
[design](docs/superpowers/specs/2026-12-14-mini-otoqi-design.md#54-authentication).

In the browser, the access token lives in memory only, never in `localStorage`. A reload loses it,
and one refresh at boot restores the session before anything is drawn, so a signed-in user never
sees the login page. A 401 triggers one refresh, then one retry. Requests in one tab share that
refresh, and a [Web Lock](https://developer.mozilla.org/docs/Web/API/Web_Locks_API) queues the
other tabs, so a refresh secret is never presented twice. Logging out returns to the login page
only once the API has ended the session.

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
    Country country "ISO 3166-1 alpha-2"
  }
```

One row per login holds the session; the transports are the brief's 230, seeded idempotently. The
schema lives in [`api/prisma/schema.prisma`](api/prisma/schema.prisma), and every migration is
plain SQL reviewed before it is committed.

## Stack

| Layer | Choice | Why |
|---|---|---|
| API | NestJS 12, ES modules, Express 5 | modules, guards and pipes give auth, permissions and validation clear homes |
| Data | PostgreSQL 17, Prisma 7 | one readable schema for tables, enums and types; reviewed SQL migrations |
| Auth | JWT HS256, argon2id, rotating refresh cookie | revocable sessions without new infrastructure |
| Web | React 19, Vite 8, TanStack Query, CSS Modules on OTOQI's colour tokens, DM Sans, Phosphor icons, React Aria Components | two screens; server state is the only hard state; an accessible combobox for the filters |
| Tests | Vitest, supertest, Testcontainers, MSW, Playwright | the real app against a real Postgres, the real UI in a real browser |
| Infra | Cloud Run, Cloud SQL, Secret Manager, Terraform, Netlify | scale to zero, migrations before traffic, infrastructure reviewable and destroyable |
| CI/CD | GitHub Actions, Workload Identity Federation | checks on every pull request, deploys with no long-lived key |

## Quick start

You need Docker.

```bash
docker compose up --build --wait      # Postgres, its migrations and seed, the API, then the web app
```

Open <http://localhost:8080> in Chrome or Firefox and sign in with one of the brief's accounts:

| Email | Password | Role |
|---|---|---|
| `admin@otoqi.com` | `Admin2024!` | admin |
| `viewer@otoqi.com` | `Viewer2024!` | viewer |

A browser profile holds one signed-in user, so use a private window for the second account. Safari
does not keep a `Secure` cookie on `http://localhost`, so a reload there signs you out.

The API answers on <http://localhost:3000/api/v1>, its reference on
<http://localhost:3000/api/docs>. `docker compose down -v` stops everything and deletes the data.

## Getting started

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

The release step applies the migrations, then seeds the brief's two accounts (`admin@otoqi.com`,
`viewer@otoqi.com`) and its 230 transports. It is idempotent: run it again and nothing changes, an
admin's status update included. The API refuses to start when a variable is missing, its secret is
weak or the database does not answer. `docker compose down -v` stops Postgres and deletes its data. Build the API image with
`docker build -t otoqi-api api`.

With the API running, start the web app in another terminal:

```bash
cd web
npm ci
npm run dev                           # http://localhost:5173, /api forwarded to the API
```

Vite forwards `/api` to `http://localhost:3000`; set `API_PROXY_TARGET` to point it elsewhere.

Open <http://localhost:5173> in Chrome or Firefox and sign in with one of the brief's
[accounts](#quick-start).

Signed in, you land on the transport list, its total in the title:

- **Filter** by status and country: type to narrow either list, or pick from it, each country with
  its flag and each status with its badge. "All" clears one filter, "Reset" both.
- **Sort** by any column, both ways, from its header. The API sorts, and the list starts in
  scheduled order.
- **Page** through it fifty transports at a time, with Previous and Next. A new filter or sort
  starts again from the first page.
- **Dates** show in your own time zone, with its abbreviation: `18 May 2025, 10:00 CEST` in Paris.
- **Statuses:** the viewer sees a coloured badge. The admin gets a select instead, and a change
  shows on its row once the API has saved it and the list has been read again: a brief check, the
  row lighting up, and an announcement for screen readers. A failed change says why on the row.
- **Feedback:** skeleton rows while the list first loads, a way to reset the filters when nothing
  matches, an alert with Retry when the API fails, and a notice on the login page when a session
  has ended.

Every state, at 1280px and 390px, is in [`docs/screenshots/09b`](docs/screenshots/09b).
- **Freshness:** the list is read again every 30 seconds, so a second window sees a change
  without a reload.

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

In `api/`:

```bash
npm run lint        # ESLint with typed rules, then Prettier
npm run typecheck   # tsc --noEmit
npm test            # unit tests
npm run test:e2e    # the application over HTTP, on a migrated Postgres in Docker
```

The e2e suite starts its own Postgres with Testcontainers, so Docker must be running. CI generates
the Prisma client, then runs the same four commands on every pull request and on every push to
`main`.

In `web/`:

```bash
npm run lint        # ESLint with typed and React hooks rules, then Prettier
npm run typecheck   # tsc -b, the app, the Vite config and the browser flows
npm test            # Vitest in jsdom: Testing Library drives the pages, MSW stands in for the API
npm run build       # the static bundle, in dist/
npm run e2e         # Playwright drives Chromium through the main flows, on the compose stack
```

The tests run in the Europe/Paris time zone, whatever the machine's, so the dates they check read
the same everywhere. CI runs the first four commands in a second job.

The browser flows need the [compose stack](#quick-start) running, and Chromium installed once with
`npx playwright install chromium`. They cover the happy path and the critical case: an admin
filters, changes a status and keeps it across a reload, then a viewer gets badges and no select.
The admin's flow puts the status back, so they rerun on the same data. CI runs them in a third job,
after `docker compose up --build --wait`, which also builds both images and runs the release job
before any deploy.

In `infra/`, with Terraform 1.15:

```bash
terraform fmt -check -recursive   # formatting
terraform init -backend=false     # the providers of the lock file, without the state
terraform validate                # the configuration holds together
```

CI runs the same three commands in a fourth job, and refuses providers the lock file does not list.

## API

Base URL: `/api/v1`.

API reference: Swagger UI at <http://localhost:3000/api/docs> on the local API, built from the code,
and its OpenAPI document at `/api/docs-json`; the deployed one is at
<https://otoqi-test.netlify.app/api/docs>.

| Method | Path | Access | Success | Errors |
|---|---|---|---|---|
| `POST` | `/auth/login` | public | `200` token, role, expiry, permissions + cookie | `400` `401` `429` |
| `POST` | `/auth/refresh` | refresh cookie | `200` new token + rotated cookie | `401` |
| `POST` | `/auth/logout` | refresh cookie | `204` | |
| `GET` | `/transports?status=&country=&sort=&order=&limit=&cursor=` | `transports:read` | `200` one page of transports; its total and next page in headers | `400` `401` `403` |
| `PATCH` | `/transports/:id` | `transports:update-status` | `200` the updated transport | `400` `401` `403` `404` |

A transport has the dataset's eight fields. `status` is one of `Start`, `inGoing`, `Finish`,
`atRisk`; `country` one of `FR`, `DE`, `IT`, `ES`.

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

The list comes one page at a time. Every parameter is optional, and they combine:

| Parameter | Values | Default |
|---|---|---|
| `status`, `country` | the filters, values above | all transports |
| `sort` | any of the eight fields | `scheduled_at` |
| `order` | `asc`, `desc` | `asc` |
| `limit` | 1 to 100 | 50 |
| `cursor` | opaque: copy it from the `Link` header | the first page |

The body is the page, an array as the brief has it. `X-Total-Count` gives how many transports match
the filters, and `Link: <…>; rel="next"` the next page, the same request with its cursor, until the
last page. `id` breaks ties; names sort as a reader expects, accents included; statuses and
countries sort in the order above. The cursor holds the last row's position, so a page never skips
or repeats a row when a status changes in between. A bad value answers 400, a malformed cursor
`400 {"error":"Invalid cursor"}`.

Against the local API, a cookie jar keeps the refresh token as a browser would: `-c` stores what
the API sets, `-b` sends it back. `jq` keeps the access token from the login's body, and the
transport calls send it as `Authorization: Bearer <token>`.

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
it over plain HTTP on `localhost` only. Send a refresh cookie that was already rotated and the
session ends: its access token stops working too.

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

`terraform output` also gives the service URL, which Netlify's proxy points at, the service and job
names, the runtime and release accounts and the Cloud SQL connection name.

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

A failed release stops the deploy, and the service keeps its current revision. Deploys never run in
parallel and are never cancelled midway; a merge that lands while one runs waits, and a newer one
replaces it in the queue, which is harmless since each image holds every earlier change. A pull
request never deploys: the federation admits only `ci.yml` run by a push to `main`, so no other
workflow, and no manual or scheduled run, can take the deployer's identity.

Netlify builds the web app on its own, with no token in GitHub, so the web app can go live a few
minutes before the API it calls. A change to the contract therefore ships in two steps (expand,
then contract): the API first accepts and sends both forms, the web app moves, then the old form
goes. Netlify builds: in `web/`, the typecheck, the tests
and the build, then it publishes `dist/` and forwards `/api/*` to the service, as
[`netlify.toml`](netlify.toml) says. The files it serves carry a `'self'`-only Content Security
Policy, whose styles also admit, by its hash, the one stylesheet React Aria injects; the API's
responses keep the headers the API sets.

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

<details>
<summary>The tree, and what each part holds</summary>

```
api/                     NestJS API
├── prisma/              schema and reviewed SQL migrations
└── src/
    ├── config/          environment validated at boot
    ├── common/          what no feature owns: constants, errors, filters, decorators, types
    ├── database/        Prisma service, connection URL, seed
    └── modules/         auth (who you are), authorization (what you may do), transports
web/                     React app (blocks 7 to 9b)
├── e2e/                 Playwright flows, run on the compose stack
└── src/
    ├── app/             the root: restores the session at boot, then the login page or the shell
    ├── features/        one folder per feature: auth (sign-in, the session in memory, its refresh),
    │                    transports (the list, its filters, sort and pages, the status select)
    ├── shared/          what no feature owns: the HTTP client, the controls, the design tokens
    └── test/            the Vitest setup and the MSW server
infra/                   Terraform: Cloud Run, Cloud SQL, secrets, registry, keyless CI
docs/superpowers/        the design and the implementation plan
netlify.toml             Netlify: the web app's build, the /api proxy, the security headers
```

</details>

## Roadmap

Built in sixteen blocks, one pull request each, every one checked by CI and the main session before it is merged; the risky ones reviewed on GitHub.

| | Block | |
|:---:|:---:|---|
| ✅ | 0 | Repository |
| ✅ | 1 | API skeleton: validated config, uniform errors, CI |
| ✅ | 2 | Database: Prisma schema, migrations, Testcontainers |
| ✅ | 3 | Seed: the demo accounts and the 230 transports |
| ✅ | 4 | Authorization: permission matrix, deny by default |
| ✅ | 5 | Authentication: login, sessions, refresh, logout |
| ✅ | 5b | API reference: OpenAPI document and Swagger UI |
| ✅ | 6 | Transports API: list, filters, status update |
| ✅ | 6b | Pagination: keyset cursor, server-side sort, total and next link |
| ✅ | 7 | Web skeleton: OTOQI's look, controls, HTTP client |
| ✅ | 8 | Web auth: session, refresh, sign-in |
| ✅ | 9 | Web transports: list, filters, sort, pages, status update |
| ✅ | 9b | Polish: feedback states, searchable filters, motion, responsive, accessibility |
| ✅ | 10 | Full stack with Docker Compose, browser tests |
| ✅ | 11 | Infrastructure: Terraform for Cloud Run, Cloud SQL and secrets |
| ✅ | 12 | Delivery: deploy on every push to `main`, Netlify, first release |

## Decisions and scope

Every choice is written down with its reason, the alternative it beat and its cost in the
[design's decisions](docs/superpowers/specs/2026-12-14-mini-otoqi-design.md#13-decisions-explained).
What is deliberately left out, and what we would do about it, is in
[§15 Out of scope](docs/superpowers/specs/2026-12-14-mini-otoqi-design.md#15-out-of-scope).

## How AI was used

See [AI_WORKFLOW.md](AI_WORKFLOW.md): how the app was designed, reviewed, planned and built with
Claude Code, one pull request per block.
