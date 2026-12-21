<div align="center">

<img src=".github/assets/logo.svg" width="96" height="96" alt="Mini OTOQI logo">

# Mini OTOQI

_The transport list OTOQI's ops teams watch every day, behind a secure login:
search it, filter it, and, as an admin, update a transport right from the list._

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

> [!NOTE]
> **The live demo is shut down.** The technical test is over, so its GCP project is deleted:
> the web app still loads, but signing in and the API links below no longer work. To
> see it running, ask the author, or start it locally with the [quick start](#quick-start).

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
| **Search as you type** | One box finds a transport by its ID, plate, places or driver, accents and separators aside, through a column Postgres keeps and a trigram index. |
| **The brief's contract, versioned** | Every endpoint lives under `/api/v1`, with the brief's payloads, status codes and error bodies. |
| **Built to be read** | Small blocks, one pull request each after the first commit, tests at every level, every choice recorded with the alternative it beat. |

## The app

The home page counts the transports and those at risk. The transport list, at `/transports`:

- **Search** by ID, plate, place or driver as you type: `garcia` finds Carlos García's transports,
  `vx658` the plate `VX-658-CS`.
- **Filter** by status and country, **sort** by any column, **page** fifty at a time.
- **Share** a view: the search, the filters and the sort live in the address.
- **Copy** an ID or a plate in one click.
- **Update** a status from its row as an admin; a viewer sees a badge.
- **Stay fresh**: the list is read again every 30 seconds.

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
API, so the refresh cookie stays first-party. Migrations and the seed run in a release job before a
new revision takes traffic. [Deployment](docs/deployment.md) has the details.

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

Every route is protected unless it says `@Public()`, and must name its permission: a forgotten
decorator answers 403. [In full](docs/how-it-works.md#a-request-end-to-end).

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

The token is bound to a session the API reads on every request, so a logout, a replayed refresh
token or a demotion applies at the next request. [In full](docs/how-it-works.md#authentication).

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

The cursor is a position, not an offset: a deep page costs what the first does, and a status
changed in between never skips or repeats a row. [In full](docs/how-it-works.md#paging).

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
    text search_text "written by Postgres, for the search"
  }
```

[In full](docs/how-it-works.md#data-model), and the [schema](api/prisma/schema.prisma).

## Stack

| Layer | Choice | Why |
|---|---|---|
| API | NestJS 12, ES modules, Express 5 | modules, guards and pipes give auth, permissions and validation clear homes |
| Data | PostgreSQL 17, Prisma 7 | one readable schema for tables, enums and types; reviewed SQL migrations |
| Auth | JWT HS256, argon2id, rotating refresh cookie | revocable sessions without new infrastructure |
| Web | React 19, Vite 8, React Router, TanStack Query, Zustand, CSS Modules on OTOQI's colour tokens, DM Sans, Phosphor icons, React Aria Components | an address for every page and view; server state is the only hard state; the session in one small store; an accessible combobox for the filters |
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

## Documentation

| | |
|---|---|
| [API](docs/api.md) | endpoints, parameters, search, permissions, errors, `curl` examples |
| [How it works](docs/how-it-works.md) | requests, authentication, paging, search and data, in full |
| [Development and tests](docs/development.md) | running it on your machine, changing the schema, every test level, CI |
| [Deployment](docs/deployment.md) | first deploy, every push to `main`, rollback, teardown |
| [Project structure](docs/project-structure.md) | where each kind of file lives, and why |
| [Roadmap](docs/roadmap.md) | the eighteen blocks, one pull request each |
| [Design](docs/superpowers/specs/2026-12-14-mini-otoqi-design.md) | every decision with the alternative it beat ([§13](docs/superpowers/specs/2026-12-14-mini-otoqi-design.md#13-decisions-explained)), and what was left out on purpose ([§15](docs/superpowers/specs/2026-12-14-mini-otoqi-design.md#15-out-of-scope)) |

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
