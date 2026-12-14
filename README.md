# Mini OTOQI

A mini version of OTOQI's ops tool: the transport list served by an authenticated API, with a web
app connected to it. Ops viewers monitor transports across France, Germany, Italy and Spain and
filter them by status and country; ops admins also update a transport's status from the list.

## What it is

Coming with block 12: the live URLs and the test accounts.

## Quick start

Coming with block 10.

## Development

Node 24 (`.nvmrc`), npm and Docker. The API reads `api/.env` and refuses to start when a
variable is missing, its secret is weak or the database does not answer:

```bash
nvm use
cp api/.env.example api/.env
openssl rand -base64 32               # paste the output as JWT_SECRET in api/.env
docker compose up --build release     # Postgres on 127.0.0.1:5434, migrated; it keeps running
cd api
npm ci
npx prisma generate                   # the typed client, in src/generated (not committed)
npm run start:dev                     # http://localhost:3000/api/v1
```

The schema is `api/prisma/schema.prisma`. In `api/`:

```bash
npx prisma migrate dev --name <change>   # write the SQL migration of a schema change and apply it
npx prisma generate                      # after pulling a schema change
```

Review the generated `prisma/migrations/*/migration.sql` before committing it. From the repository
root, `docker compose down -v` stops Postgres and deletes its data.

Build the API image from the repository root: `docker build -t otoqi-api api`.

## API

Coming with blocks 5 and 6.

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

## Deploy

Coming with block 11.

## Architecture and decisions

Coming with block 12.

## Out of scope

Coming with block 12.

## How AI was used

See [AI_WORKFLOW.md](AI_WORKFLOW.md): how the app was designed, reviewed, planned and built with
Claude Code, one pull request per block. The design and the implementation plan are in
[`docs/superpowers/`](docs/superpowers/).
