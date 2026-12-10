# OTIUM

**Leisure — A calmer mind.**

In classical Roman thought, _otium_ referred to leisure and contemplative free
time, often contrasted with _negotium_, the demands of work and public life.
OTIUM takes inspiration from that idea as a modern product philosophy; it is
not a claim that the historical concept described this software.

OTIUM is a privacy-first personal reflection companion in development. It aims
to offer a quiet space away from everyday demands where people can express
themselves naturally and reflect over time, without being pressured to
categorize, rate, or analyze each experience immediately. The current backend
provides secure account and personal Entry APIs; the writing experience is
still being built.

## Current development status

OTIUM is an active development project, not a production-ready service. The
backend currently provides authentication, user account operations, and an
authenticated API for personal entries. The React frontend is an early visual
shell and is not yet connected to those APIs.

| Area              | Current state                                                                                                                                 |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend API       | Authentication, user operations, password reset, and Entry CRUD are implemented.                                                              |
| PostgreSQL        | Prisma models and migrations cover users, sessions, consent, entries, themes, and insights.                                                   |
| Frontend          | Vite/React app with a single placeholder home route; Entry writing and account flows are not implemented in the UI.                           |
| Integration tests | PostgreSQL scenarios and a fail-closed test harness exist; live integration tests have not been verified against the dedicated test database. |
| AI processing     | Planned. The Python worker file contains a TODO outline; there is no running embedding, clustering, or insight pipeline.                      |
| Desktop app       | An incomplete Electron shell; not a supported end-user client yet.                                                                            |

## Product philosophy

- Keep the writing experience calm and user-led.
- Treat personal entries as sensitive data and enforce ownership in the API.
- Introduce any future pattern-finding in the background, without interrupting
  the person writing.
- Build and verify the core product before adding AI processing.

## Implemented functionality

### Backend

- Registration, login, refresh-token rotation, logout, and authenticated profile
  operations.
- Password update and password-reset flows.
- JWT authentication from an access-token cookie or Bearer token. Deleted users
  are rejected by authentication middleware.
- Entry create, list, retrieve, update, and soft-delete endpoints. Entry access
  is scoped to the authenticated user; deleted entries are excluded from normal
  active-entry operations.
- Entry content validation: non-empty text up to 10,000 UTF-8 bytes. Lists use
  bounded page/limit pagination and are ordered newest first.
- Optional `vector(1536)` Entry embedding storage. New entries have a NULL
  embedding; changing content clears any existing embedding. A worker to
  populate it later is not implemented.
- Centralized JSON error responses and a Node.js built-in test suite with
  mocked Prisma behavior.

### Frontend

The frontend currently renders a home shell with a navigation placeholder. It
does not yet provide signup/login screens, an Entry editor, Entry history, or
API integration.

## Technology

### Currently used

- **Frontend:** React, React Router, Vite, Tailwind CSS
- **Backend:** Node.js, Express
- **Data:** PostgreSQL, Prisma ORM 7, `@prisma/adapter-pg`, pgvector
- **Tests:** Node.js `node:test` runner
- **Desktop experiment:** Electron

The current frontend package does not include Zustand, TanStack Query, or
shadcn/ui. Redis, BullMQ, and the Python AI stack are not part of the running
application yet.

## Architecture

```mermaid
flowchart LR
  Browser[React + Vite frontend<br/>Early shell; API integration pending]
  API[Express REST API]
  Auth[JWT middleware]
  Routes[User and Entry routes]
  Services[Controllers and services]
  Prisma[Prisma 7 + PostgreSQL adapter]
  DB[(PostgreSQL<br/>Users, sessions, entries, themes, insights)]
  Future[Planned Python processing worker]
  Queue[Planned Redis + BullMQ]

  Browser -. not connected yet .-> API
  API --> Auth
  API --> Routes
  Routes --> Services
  Services --> Prisma
  Prisma --> DB
  Future -. planned jobs .-> Queue
  Queue -. planned processing .-> DB
```

The database includes Theme and Insight models, but the application does not
currently generate these records through an AI pipeline. The dashed worker and
queue connections are planned, not implemented.

## Repository layout

```text
backend/
  app.js                     Express application and API mounting
  index.js                   Server startup
  prisma/                    Prisma schema and migration history
  prisma.config.ts           Prisma 7 configuration
  src/
    controllers/             HTTP request handlers
    middlewares/             Authentication and error handling
    routes/                  User and Entry API routes
    services/                Account, token, and Entry operations
    db/                      Prisma client and PostgreSQL adapter
    utils/                   Validation and response helpers
  test/                      Mocked tests and PostgreSQL integration suite
frontend/
  src/                       React application and placeholder home page
ai-worker/
  src/worker.py              TODO outline only; no worker implementation
desktop/
  main.js                    Incomplete Electron shell
docs/
  DEVELOPMENT.md             Development, API, and test database guidance
AGENTS.md                    Project-specific development instructions
```

## API overview

All endpoints are mounted under `/api/v1`. Protected endpoints accept the
access-token cookie or a Bearer token.

| Method         | Path                       | Purpose                                       | Access                       |
| -------------- | -------------------------- | --------------------------------------------- | ---------------------------- |
| `POST`         | `/users/register`          | Register an account                           | Public                       |
| `POST`         | `/users/login`             | Log in                                        | Public                       |
| `POST`         | `/users/refresh-token`     | Rotate refresh and access tokens              | Refresh cookie               |
| `POST`         | `/users/logout`            | Revoke refresh session and clear auth cookies | Protected                    |
| `GET`, `PATCH` | `/users/profile`           | Read or update current profile                | Protected                    |
| `PUT`          | `/users/password`          | Change current password                       | Protected                    |
| `POST`         | `/users/reset`             | Request a password reset                      | Public                       |
| `PUT`          | `/users/reset-password`    | Complete a password reset                     | Public, reset token required |
| `POST`         | `/entries`                 | Create an Entry                               | Protected                    |
| `GET`          | `/entries?page=1&limit=20` | List current user's active Entries            | Protected                    |
| `GET`          | `/entries/:id`             | Retrieve an active Entry                      | Protected, owner only        |
| `PATCH`        | `/entries/:id`             | Update Entry content                          | Protected, owner only        |
| `DELETE`       | `/entries/:id`             | Soft-delete an Entry                          | Protected, owner only        |

Entry create and update accept `{ "content": "..." }`. Responses omit the
owner ID and embedding. Entry lists default to 20 items, allow up to 100 per
page, and cap the requested offset. Missing, foreign-owned, and soft-deleted
Entries share the same not-found behavior. See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)
for response examples, validation details, and test database instructions.

## Local development

Use separate terminal sessions for the frontend and backend. Install
dependencies in each application directory; there is no root-level package
manifest.

### Backend

Requirements: Node.js/npm and a local PostgreSQL database with the pgvector
extension available. The backend reads configuration from its environment
(commonly `backend/.env`). Set the required values described in
`backend/src/config/env.config.js` locally; do not commit credentials or real
secrets.

```powershell
cd backend
npm install
npx prisma validate
npx prisma generate
npm run start
```

The server uses `PORT` when supplied and otherwise listens on port `8000`.
Before applying migrations, verify the configured database is the intended
local development database. The Stage 1 migration replaces an incorrectly
typed Entry embedding column and aborts if the Entry table has rows. Never run
that migration against production or staging. Follow
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for the project-specific migration
and database safety steps.

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Vite prints the local development URL when it starts. The frontend is currently
a shell and does not yet call the backend API.

## Tests

Run the mocked backend suite from `backend/`:

```powershell
npm test
```

This runs the unit/mocked tests only. The PostgreSQL integration suite is
separate:

```powershell
npm run test:integration
```

Most recently verified during this README review, `npm test` passed all 48
mocked tests. This result does not represent a live PostgreSQL integration run.

Integration tests require a manually provisioned local database named exactly
`otium_test`, configured through `OTIUM_TEST_DATABASE_URL`. A guard requires a
loopback host and prevents fallback to the regular `DATABASE_URL`. Do not point
the test suite at `MORA`, staging, or production. The integration scenarios
have not yet been verified against a live PostgreSQL test database. See
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for safe setup and migration
instructions. `npm run test:all` runs both suites in sequence and therefore
also requires the isolated integration database.

## Roadmap

Planned work, not yet available as product functionality:

- Build the browser-based writing editor, Entry history/detail screens, and
  account flows; connect them to the existing API.
- Configure and run the isolated PostgreSQL integration suite; add reliable
  transaction rollback coverage where it can be tested without brittle setup.
- Implement background embedding and pattern processing with the planned
  Python/Redis/BullMQ infrastructure.
- Generate and surface themes or insights only after their processing and
  privacy behavior are designed and verified.
- Complete or reassess the experimental desktop client.

## Privacy and security

Entry endpoints enforce authenticated ownership, and soft deletion keeps
deleted records out of normal Entry API operations. Access and refresh tokens
use separate secrets; refresh tokens are stored as hashes and rotated against
session records. A revoked refresh session does not immediately invalidate an
already-issued access token; it remains valid until its short expiry (15
minutes by default).

This project is under development and has not been represented as a
production-ready service. Keep environment files and secrets out of source
control, use isolated local databases for development and integration tests,
and do not put private Entry data in test fixtures. For development guidance,
see [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md); project-specific instructions
are in [AGENTS.md](AGENTS.md).

## Source-available terms

There is no separate `LICENSE` file in the repository. The existing README
terms are:

Copyright © 2026 Kailash Kumawat. All rights reserved.

OTIUM is source-available for viewing and evaluation purposes, including
educational and recruitment purposes.

No permission is granted to copy, modify, distribute, publish, sublicense,
or use this source code or substantial portions of it in another project
without prior written permission from the copyright holder.

For permission to use the code, please contact the author.
