# Project structure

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
        └── transports/       the list, its search and the status update
web/                          React app
├── e2e/                      Playwright flows, run on the compose stack
└── src/
    ├── app/                  the root: the routes behind the boot restore, the shell, the home page
    ├── features/
    │   ├── auth/             sign-in, the session in memory and its refresh, useCan
    │   └── transports/       the list, its search, filters and sort in the URL, its pages, the status select
    ├── shared/               what no feature owns
    │   ├── api/              the HTTP client; knows nothing of auth
    │   ├── pagination/       what any paged list needs: readPage, useCursorStack, Pagination
    │   ├── ui/               the controls: Button, SearchField, ComboBox, Alert, Avatar, CopyableText…
    │   └── styles/           tokens.css (OTOQI's colours), base.css
    └── test/                 the Vitest setup and the MSW server
infra/                        Terraform: Cloud Run, Cloud SQL, secrets, registry, keyless CI
docs/
├── superpowers/              the design and the implementation plan
├── *.md                      the API, how it works, development, deployment, this page, the roadmap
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
