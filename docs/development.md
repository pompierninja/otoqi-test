# Development and tests

## Run it on your machine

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
[demo accounts](../README.md#live).

## Change the schema

In `api/`:

```bash
npx prisma migrate dev --name <change>   # write the SQL migration of a schema change and apply it
npx prisma generate                      # after pulling a schema change
```

Review the generated `prisma/migrations/*/migration.sql` before committing it. The search column is
the one exception: Prisma models no generated column, so its migration is written by hand and the
schema copies the expression `npx prisma db pull --print` reports;
`npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script` must
then print an empty migration.

## Tests

One command per level:

| Level | In | Command | Tests | What runs |
|---|---|---|---:|---|
| API unit | `api/` | `npm test` | 58 | Vitest on the pure functions: the environment check, the database URL, the 403 message, the permission matrix, the CSV parsing, the cursor and its sort values, the keyset condition, the next link, a search's words |
| API e2e | `api/` | `npm run test:e2e` | 140 | the real app over HTTP with supertest, on a migrated and seeded Postgres that Testcontainers starts |
| Web | `web/` | `npm test` | 177 | Vitest in jsdom: Testing Library drives the pages, MSW stands in for the API |
| Browser flows | `web/` | `npm run e2e` | 2 | Playwright drives Chromium through the main flows, on the compose stack |

The e2e suite needs Docker running. The browser flows need the
[compose stack](../README.md#quick-start) running, and Chromium installed once with
`npx playwright install chromium`. They cover the happy path and the critical case: an admin signs
in to the home page, opens a filtered list by its address, changes a status and keeps both across a
reload, then a viewer reaches the list from the home page and gets badges and no select. The
admin's flow puts the status back, so they rerun on the same data. The web tests run in the
Europe/Paris time zone, whatever the machine's, so the dates they check read the same everywhere.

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
[`ci.yml`](../.github/workflows/ci.yml)'s `api` (generate the Prisma client, lint, typecheck,
unit, e2e), `web` (lint, typecheck, tests, build), `flows` (`docker compose up --build --wait`,
which also builds both images and runs the release job, then Playwright) and `terraform` (the
three commands above, refusing providers the lock file does not list).
