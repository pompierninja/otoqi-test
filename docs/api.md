# API

Base URL: `/api/v1`. The reference is built from the code: Swagger UI at
<http://localhost:3000/api/docs> on the local API and <https://otoqi-test.netlify.app/api/docs>
deployed, its OpenAPI document at `/api/docs-json`. An e2e test fails when a route, a security
scheme or the list's two headers go missing from it.

## Endpoints

| Method | Path | Access | Success | Errors |
|---|---|---|---|---|
| `POST` | `/auth/login` | public, throttled | `200` `{ token, role, expires_in, permissions }` + cookie | `400` `401` `429` |
| `POST` | `/auth/refresh` | refresh cookie | `200` the same body + rotated cookie | `401` |
| `POST` | `/auth/logout` | refresh cookie | `204` | |
| `GET` | `/transports?q=&status=&country=&sort=&order=&limit=&cursor=` | `transports:read` | `200` one page of transports; `X-Total-Count` and `Link` headers | `400` `401` `403` |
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

## The list's parameters

The list comes one page at a time. Every parameter is optional, and they combine:

| Parameter | Values | Default |
|---|---|---|
| `q` | words to find, see [Search](#search) | every transport |
| `status`, `country` | the filters, values above | every transport |
| `sort` | any of the eight fields | `scheduled_at` |
| `order` | `asc`, `desc` | `asc` |
| `limit` | 1 to 100 | 50 |
| `cursor` | opaque: copy it from the `Link` header | the first page |

The body is the page, an array as the brief has it. Two headers carry the rest:

| Header | Value |
|---|---|
| `X-Total-Count` | how many transports match the search and the filters, the same on every page |
| `Link` | `</api/v1/transports?…&cursor=…>; rel="next"`: the same request with the next cursor, as a root-relative path, so it follows on the origin you called; absent on the last page |

`id` breaks ties; names sort as a reader expects, accents included; statuses and countries sort in
the order above. A bad value answers 400, a malformed cursor `400 {"error":"Invalid cursor"}`.

## Search

`q` holds one or more words. Each word must appear in one of the transport's text fields (the ID,
the plate, the departure, the destination, the driver), in any order, accents, case and separators
aside:

| `q` | Finds |
|---|---|
| `garcia`, `García` | Carlos García's transports |
| `vx658`, `658-CS` | the transport of plate `VX-658-CS` |
| `trp-001` | `TRP-001` |
| `muller schwabing` | Hans Müller's transports to or from Schwabing |

A word never spans two fields, and the date, the status and the country are never searched: they
have their own parameters. `q` is trimmed, holds at most 64 characters and at least one letter or
digit, or it answers 400. It is a filter like the others: the total, the `Link` and the sort
apply to its results.

## Permissions

| Permission | viewer | admin |
|---|:---:|:---:|
| `transports:read` | ✓ | ✓ |
| `transports:update-status` |  | ✓ |

Roles are data on the user; what a role may do is this matrix, in code. A route asks
`@RequirePermission(Permission.TransportsUpdateStatus)`, the web app asks `useCan(...)`, and the
403 message names the roles the matrix allows.

## Errors

Every error answers `{ "error": "<message>" }`:

| Status | Message | When |
|---|---|---|
| `400` | what is wrong: the JSON parser's message, the validation messages joined by `; `, or `Invalid cursor` | a malformed body, an unknown field or parameter, a value out of range, a search with nothing to find, a cursor that does not read |
| `401` | `Invalid credentials` | a login with a wrong email or password, the same for both |
| `401` | `Unauthorized` | no token, an expired or forged one, an ended session, a refresh that fails |
| `403` | `Forbidden — admin role required` | a viewer's status update, even with an invalid body |
| `404` | `Transport not found` | an unknown id |
| `429` | `Too many requests`, with `Retry-After` | the 11th login in a minute from one address for one account |
| `500` | `Internal server error` | anything else, logged, never a stack trace |

## Try it with curl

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

# Search a driver's transports, accents aside
curl -H "Authorization: Bearer $TOKEN" "$API/transports?q=garcia"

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
