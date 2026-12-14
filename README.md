# Mini OTOQI

A mini version of OTOQI's ops tool: the transport list served by an authenticated API, with a web
app connected to it. Ops viewers monitor transports across France, Germany, Italy and Spain and
filter them by status and country; ops admins also update a transport's status from the list.

## What it is

Coming with block 12: the live URLs and the test accounts.

## Quick start

Coming with block 10.

## Development

Node 24 (`.nvmrc`) and npm. The API reads `api/.env` and refuses to start when a variable is
missing or its secret is weak:

```bash
nvm use
cp api/.env.example api/.env
openssl rand -base64 32          # paste the output as JWT_SECRET in api/.env
cd api
npm ci
npm run start:dev                # http://localhost:3000/api/v1
```

Build the API image from the repository root: `docker build -t otoqi-api api`.

## API

Coming with blocks 5 and 6.

## Tests

In `api/`:

```bash
npm run lint        # ESLint with typed rules, then Prettier
npm run typecheck   # tsc --noEmit
npm test            # unit tests
npm run test:e2e    # the application over HTTP
```

CI runs the same four commands on every pull request and on every push to `main`.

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
