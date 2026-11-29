# Development Notes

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
backend suite from `backend/` with `npm test` (Node's built-in test runner; no
additional test dependency is required).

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
