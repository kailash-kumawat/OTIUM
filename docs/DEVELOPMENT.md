# Development Notes

The founder-approved frontend visual direction and screen flow are recorded in
[the OTIUM UI design baseline](design/otium-ui-flow/BASELINE.md), with local
reference boards and a journey presentation in `docs/design/otium-ui-flow/`.
These are design references only; the baseline identifies which depicted
features are not yet supported by the backend.

## Frontend authentication screens

The frontend provides separate public routes for `/` (Welcome), `/signup`,
`/signin`, and `/forgot-password`. Begin links to sign-up; account links connect
sign-up and sign-in; password recovery is available from sign-in. Signup calls
`POST /api/v1/users/register`, sign-in calls `POST /api/v1/users/login`, and
password recovery calls `POST /api/v1/users/reset`. The browser includes
credentials so the backend can set authentication cookies. The public
`frontend/.env.development` supplies the local API address. Override
`VITE_API_BASE_URL` for a different backend. Without a configured URL, builds
use the same-origin `/api/v1` path, which must be routed to the backend.
Signup asks for a name because the
registration API requires `name`, `email`, and `password`.

Signup returns to sign-in without creating a session. Sign-in opens the
protected `/workspace` session landing page. The workspace editor and history
are still unimplemented. On page load the app checks `/users/profile`, attempts
one cookie refresh after a 401, and restores the user if successful. The
landing page supports sign-out. Reset links open `/reset-password` with the
token and email supplied by the backend. The page removes the query string
after reading it and submits the new password with confirmation.

Authentication layouts use dynamic viewport height and a wider desktop shell.
Welcome artwork fills the main panel. Desktop sign-up, sign-in, and recovery
pair forms with botanical illustrations. Mobile Welcome uses a full-screen
illustrated composition; mobile sign-up uses the approved parchment background,
botanical framing, and account switch while preserving the backend-required
name field. Sign-in has its own mobile layout. Forgot Password uses a compact
framed card with a centered botanical sprig and landscape footer. Short
viewports can scroll rather than clipping form controls.

On mobile, the page boundaries are square and extend to the viewport edges.
Internal form controls and the password recovery card retain their own rounded
corners. Rendered examples are available in [mobile screenshots](design/mobile-screenshots/).
The full signed-in Home, editor and entry history screens remain planned.

Authentication screens live in `frontend/src/pages/auth/` and are routed directly
from `App.jsx`. They share `AuthLayout`, `AuthCard`, form controls and feedback.
`useAuthSubmission` handles request status, and `services/authService.js`
provides the authentication calls through the shared Axios client in
`services/api.js`. The page components
retain their own form fields and success messages. The auth provider stores
only the current user in memory. Tokens stay in HTTP-only cookies.

The client sends cookies with requests. The service also exposes the backend
logout, refresh and reset submission endpoints for future screens. Refresh
is explicit and rotates the backend session cookies. There is no automatic
refresh or retry interceptor. Session restoration shares an in-flight refresh
within the page. Run `npm test` from `frontend/` for the authentication client
and session tests using an Axios adapter.

### Authentication configuration and checks

Set `CORS_ORIGIN` to the exact frontend origin, without a trailing slash.
`FRONTEND_URL` optionally sets the origin used in password reset emails and
defaults to `CORS_ORIGIN`. Production reset links require HTTPS. The frontend
uses `VITE_API_BASE_URL` when configured. The backend also requires
`DATABASE_URL`, `NODE_ENV`, access and refresh token secrets and expiries,
EmailJS service, template, public and private key variables, and
`TERMS_VERSION` and `PRIVACY_VERSION`. Keep secret values out of version control.
Configure the EmailJS template to use `reset_password_link`.

The new consent migration allows `Consent.revoked_at` to be null, which signup
requires for an active consent record. Review and apply the migration to the
intended database before live testing. Generate the Prisma client after schema
changes. The HTTP lifecycle test uses in-memory Prisma and a mocked email
provider and does not verify PostgreSQL or actual email delivery.

Cookie-authenticated mutations require a matching Origin header. Browser
requests include credentials. Refresh tokens have a unique JWT ID so rotation
cannot reuse a token issued in the same second. Revoking a session prevents
refresh. Already issued access JWTs remain valid until their expiry if copied
outside the browser, because access verification does not check session IDs.

## Entry database fields

The Entry model stores a nullable pgvector `vector(1536)` embedding. Embeddings
are not required when writing an entry and should be populated by a future
worker. Entry soft deletion uses nullable `deleted_at`; edits update
`updated_at`, which has a database default and Prisma `@updatedAt` behavior.

Migration `20261124090000_align_entry_embedding_and_timestamps` corrects the
previous `vector[]` column and adds the Entry timestamps. It takes an exclusive
lock and aborts if the Entry table contains any rows because replacing the
incorrectly typed embedding column is destructive. This migration must only be
used in the verified empty local development database unless a separate data
preservation plan is approved for another environment.

From `backend/`, validate and generate with the installed Prisma CLI, then apply
pending migrations only to the intended local database:

```powershell
node_modules\.bin\prisma.cmd validate
node_modules\.bin\prisma.cmd generate
node_modules\.bin\prisma.cmd migrate deploy
```

## Authentication and API errors

Protected routes authenticate from the access-token cookie or a Bearer token.
The middleware loads the active user from PostgreSQL and excludes soft-deleted
users; application code should derive ownership from `req.user.id`. Refresh
session revocation does not immediately revoke an already-issued access token;
access tokens remain valid until their 15-minute expiry.

Login rejects missing, soft-deleted, and password-mismatched accounts with the
same authentication response. Refresh tokens are stored as SHA-256 hashes,
rotated transactionally, and checked against both JWT expiry and the matching
unrevoked, unexpired Session row. `POST /api/v1/users/refresh-token` rotates
both access-token and refresh-token cookies. Cookie lifetimes follow each
signed token's expiration; logout revokes the matching refresh session when
present and clears both cookies idempotently.

Express errors are handled after API routes and serialized with `data`,
`statusCode`, `message`, `success`, and `errors`. `ApiError` details are
preserved, while unexpected errors use a generic 500 response. Run the focused
mocked backend suite from `backend/` with `npm test` (Node's built-in test
runner; no additional test dependency is required).
For unexpected 500 errors, `NODE_ENV=development` also logs the request method,
path, and server-side error in the backend terminal. The client still receives
only the generic 500 response. Check this terminal when signup or another API
request fails.

Signup maps Prisma `P2002` unique-constraint errors raised during its transaction
to the existing `409 User already exists` API error. Other transaction failures
are rethrown unchanged. The regression coverage is in
`backend/test/signup-duplicate.test.js`.

## Entry API

All Entry endpoints require the access-token authentication middleware. The API
is mounted at `/api/v1/entries`; ownership always comes from the authenticated
database user (`req.user.id`). Entry responses include `id`, `content`,
`created_at`, and `updated_at`; they never include embeddings or user IDs.

| Method and path | Behavior |
| --- | --- |
| `POST /api/v1/entries` | Create an entry. |
| `GET /api/v1/entries?page=1&limit=20` | List the current user's active entries, newest first. |
| `GET /api/v1/entries/:id` | Retrieve one active entry owned by the current user. |
| `PATCH /api/v1/entries/:id` | Replace entry content; invalidate its embedding when content changes. |
| `DELETE /api/v1/entries/:id` | Soft-delete the entry by setting `deleted_at`. |

Create and update accept exactly one JSON field, `content`. It must be a string
containing non-whitespace text and may be at most 10,000 UTF-8 bytes. Larger
content returns HTTP 413. The JSON parser allows up to 128 KiB so JSON escaping
does not prevent valid content near the API limit from reaching validation.
Malformed UUIDs, unexpected body/query fields, and invalid pagination values
return HTTP 400.

Listing defaults to page 1 and 20 entries per page. `limit` is capped at 100,
and the requested offset is capped at 10,000 rows. The response's `data` contains
`entries` and `pagination` (`page`, `limit`, `totalItems`, `totalPages`,
`hasNextPage`, and `hasPreviousPage`). List, detail, update, and delete queries
are scoped to the authenticated user's ID and `deleted_at: null`; missing,
foreign-owned, and already-deleted entries share the same 404 response.

The generated Prisma API omits the optional unsupported pgvector field. Entry
creation omits it, allowing PostgreSQL to store NULL in the nullable column.
When content changes, Prisma updates the content and timestamp, then a tagged,
parameterized SQL statement clears only the unsupported embedding column in the
same transaction. No placeholder vectors are written.

Create request:

```json
{
  "content": "Today I took a quiet walk and felt more settled afterward."
}
```

Create response example. Detail uses the same `data` fields with HTTP/status
code 200 and the message `Entry fetched successfully`.

```json
{
  "data": {
    "id": "11111111-1111-4111-8111-111111111111",
    "content": "Today I took a quiet walk and felt more settled afterward.",
    "created_at": "2026-11-27T10:00:00.000Z",
    "updated_at": "2026-11-27T10:00:00.000Z"
  },
  "statusCode": 201,
  "message": "Entry created successfully",
  "success": true
}
```

Update request uses the same `{ "content": "..." }` shape.

Delete response example:

```json
{
  "data": {
    "id": "11111111-1111-4111-8111-111111111111",
    "deleted_at": "2026-11-27T10:05:00.000Z"
  },
  "statusCode": 200,
  "message": "Entry deleted successfully",
  "success": true
}
```

List response shape:

```json
{
  "data": {
    "entries": [
      {
        "id": "11111111-1111-4111-8111-111111111111",
        "content": "Today I took a quiet walk.",
        "created_at": "2026-11-27T10:00:00.000Z",
        "updated_at": "2026-11-27T10:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "totalItems": 1,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPreviousPage": false
    }
  },
  "statusCode": 200,
  "message": "Entries fetched successfully",
  "success": true
}
```

## PostgreSQL integration test environment

The ordinary `npm test` and `npm run test:unit` commands run only mocked tests.
Their preload replaces any inherited `DATABASE_URL` with a synthetic local
URL, so those commands cannot fall back to the development database `MORA`.
The PostgreSQL suite is separate and runs serially with
`npm run test:integration`; `npm run test:all` runs the unit and integration
suites in sequence.

Integration commands require `OTIUM_TEST_DATABASE_URL`. The test preload
validates it before importing the Prisma client or application modules. It must
be a PostgreSQL URL whose database is exactly `otium_test` and whose host is
`localhost`, `127.0.0.1`, or `::1`. The validated value is then assigned to
`DATABASE_URL`; the normal `.env` value is never used as a fallback. Validation
errors do not include the supplied URL or credentials. Integration-only JWT and
email settings are synthetic values and are not inherited from `.env`.

The dedicated `otium_test` database must be created manually in the same local
PostgreSQL instance used for development. It was absent at the time this setup
was prepared. Do not point these commands at `MORA`, staging, or production.
For example, from a local PowerShell terminal, connect to the local maintenance
database with your PostgreSQL administration tool and issue the following SQL,
substituting the existing local development role:

```sql
CREATE DATABASE otium_test OWNER <local_development_role>;
```

Then set a dedicated URL in the terminal. Replace the placeholders locally;
never save real credentials in source control. Percent-encode reserved URL
characters in the password.

```powershell
$env:OTIUM_TEST_DATABASE_URL = "postgresql://<local_role>:<local_password>@localhost:5432/otium_test?schema=public"
npm run test:db:status
```

The status and migration commands use a small launcher that validates the
dedicated URL first, sets `DATABASE_URL` only after validation, and then starts
the local Prisma 7 CLI. Once the database is confirmed as the local test
database, apply checked-in migrations with:

```powershell
npm run test:db:migrate
```

This command is intentionally limited to `prisma migrate deploy`; it does not
offer reset, drop, truncate, or `db push` operations. The Stage 1 migration
requires an empty Entry table because it replaces the old embedding column. A
newly created test database satisfies that condition; stop if it does not.

Run the suites from `backend/`:

```powershell
npm test
npm run test:integration
npm run test:all
```

The integration harness starts Express on an ephemeral loopback port, creates
synthetic users with unique `example.invalid` email addresses, signs access
tokens with test-only secrets, and tracks IDs created by each test context.
Cleanup is scoped to those IDs and synthetic user IDs, deletes dependent rows
before parent rows, and never performs database-wide cleanup. Tests run with
concurrency set to one initially. Connections and server listeners are closed
by the shared cleanup helper.

`backend/test/integration/entries.integration.test.js` exercises Entry create,
list, detail, update, soft delete, ownership, validation, and authentication
against PostgreSQL. It inspects persisted row state and uses a real pgvector
value to verify that changing content clears an existing embedding. The test
runner discovers `*.integration.test.js` files and runs them serially; helper
cleanup is limited to tracked Entry IDs and the fresh synthetic test-user IDs.

The update-transaction rollback case is intentionally not forced: reliably
failing the embedding-clear step after the content update would require schema
or trigger manipulation, or brittle connection-state assumptions. These
integration scenarios have not been run until the dedicated test database is
created, configured, and migrated. The preflight test alone only validates the
approved local database name and host; it does not prove PostgreSQL
connectivity. If the guard refuses a URL, correct the dedicated variable
rather than bypassing the check. If connection or migration status fails,
verify the local PostgreSQL service, database creation, pgvector availability,
and test-role permissions without changing `MORA`.
