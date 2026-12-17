# How it works

The [README](../README.md) draws each part; this page tells it in full. Every choice, with the
alternative it beat and its cost, is in the
[design's §13](superpowers/specs/2026-12-14-mini-otoqi-design.md#13-decisions-explained).

## A request, end to end

Every route is protected unless it says `@Public()`, and every protected route must name its
[permission](api.md#permissions): a forgotten decorator answers 403, not 200. Guards run before
validation, so a viewer never learns what a valid body looks like. The login route adds one guard
of its own after these two, its throttle, which answers 429. Every error, whatever its source,
answers [one shape](api.md#errors):

```json
{ "error": "Forbidden — admin role required" }
```

## Authentication

Passwords are hashed with argon2id at OWASP's minimum (19 MiB, 2 passes, 1 lane), and a login is
throttled to 10 attempts a minute per client address and account. The token says which session it
belongs to; the guard reads that session and its user in one statement, so the database, not the
token, says who you are and which role you hold. A demoted admin loses the update at the next
request, with the same token. The token's `user_id` and `role` claims are the brief's, and inform
only.

A refresh secret that is not the current one, however old, revokes its session: the client or a
thief holds a copy, and both lose access at their next request. Trade-offs are in the
[design](superpowers/specs/2026-12-14-mini-otoqi-design.md#54-authentication).

In the browser, the access token lives in memory only, never in `localStorage`. A reload loses it,
and one refresh at boot restores the session before anything is drawn, so a signed-in user never
sees the login page. A 401 triggers one refresh, then one retry. Requests in one tab share that
refresh, and a [Web Lock](https://developer.mozilla.org/docs/Web/API/Web_Locks_API) queues the
other tabs, so a refresh secret is never presented twice. Logging out returns to the login page
only once the API has ended the session.

## Paging

The cursor is a position, the last row's sort value and id, not an offset: a page starts strictly
after it, read from an index, so a deep page costs what the first does, and a status changed in
between never skips or repeats a row. The one extra row says whether a page follows. The total
and the page come from one repeatable-read snapshot, so they agree. The paging itself is no list's:
the API keeps it in `common/pagination` and the web app in `shared/pagination`, and a second list
would declare only its filters, its sort fields and its query.

## Search

Postgres keeps each transport's text as the search reads it, in a column it generates and nobody
else writes: `search_text`, the five text fields decomposed, their letters and digits only, lower
case (`Carlos García` is `carlosgarcia`, `VX-658-CS` is `vx658cs`). The API writes a search's
words by the same rule, and each word must appear in that column, which one trigram index serves:
on a million rows, a word few transports hold answers in under 10 ms. The fields are joined by a
space no word can hold, so a word never spans two of them.

In the web app the search is typed in the filter bar and sent once the typing pauses, 300 ms
after the last key: one request per pause, never one per key. It lives in the address with the
filters, so a search can be shared and survives a reload. Typing refines the search in force
without a new history entry, so Back leaves it in one step; the field follows Back and Reset.

## Data model

One row per login holds the session; the transports are the brief's 230, seeded idempotently.
Three indexes serve the list's default order: `(scheduled_at, id)` alone, and behind `status` and
behind `country`; a fourth, on `search_text`, serves the search. The schema lives in
[`api/prisma/schema.prisma`](../api/prisma/schema.prisma), and every migration is plain SQL
reviewed before it is committed.
