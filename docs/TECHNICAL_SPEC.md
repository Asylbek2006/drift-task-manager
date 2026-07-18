# Drift — Technical Specification

This document is the engineering spec for **Drift**, a full-stack task manager.
It records what the system does, how it is built, and the decisions behind it —
the kind of write-up a reviewer or teammate can read to understand the project
without reading every line of code.

---

## 1. Goal

Ship a small but **production-shaped** CRUD application: authenticated users
manage tasks organized into categories, with search, filtering, sorting,
pagination, due dates, and dashboard analytics. The emphasis is on doing the
fundamentals well — security, tests, documentation, containerization, CI —
rather than on feature count.

## 2. Architecture

```
Browser (vanilla JS SPA, served statically)
        │  fetch  /api/*   (JWT in Authorization header)
        ▼
Express app  (app.js)
  ├─ security:   helmet · CORS · rate-limit · mongo-sanitize · hpp · compression
  ├─ routes:     /auth  /users  /tasks  /categories
  ├─ middleware: JWT auth guard · Joi validation · global error handler
  ├─ docs:       /api/docs (Swagger UI)  ·  /api/docs.json (OpenAPI 3)
  └─ controllers → Mongoose models → MongoDB
```

The Express server also serves the SPA, so the whole product deploys as **one
service** (simple to host on Render's free tier).

### Layering

| Layer | Responsibility |
|---|---|
| `routes/` | HTTP surface: method + path → middleware chain → controller |
| `middleware/` | Cross-cutting concerns: auth, validation, security, errors |
| `controllers/` | Request/response handling and orchestration |
| `models/` | Mongoose schemas, indexes, virtuals, hooks |
| `config/` | Environment, DB connection, OpenAPI spec |
| `utils/` | `asyncHandler`, `ApiError` |
| `public/` | Frontend SPA (HTML/CSS/JS) |
| `tests/` | Jest + supertest integration tests |

## 3. Data model

Three related collections, each owned by a user (`userId`):

- **User** — `name`, `email` (unique), `password` (bcrypt-hashed, `select:false`).
- **Category** — `name`, `color` (hex), `userId`. Unique per `(userId, name)`.
- **Task** — `title`, `description`, `status`, `priority`, `dueDate`,
  `completedAt`, `category` (ref), `userId`, timestamps. Exposes an `isOverdue`
  virtual and keeps `completedAt` in sync with `status` via a pre-save hook.

Relationships: `User 1—* Task`, `User 1—* Category`, `Category 1—* Task`.
Deleting a category detaches it from its tasks (they are kept, uncategorized).

Indexes back the common access patterns: a text index on `title`/`description`
for search, and compound `userId + {status, priority, dueDate, category}`
indexes for filtered lists.

## 4. API

Base path `/api`. All non-auth routes require `Authorization: Bearer <jwt>`.

| Method | Path | Notes |
|---|---|---|
| POST | `/auth/register` | Rate-limited; returns user + JWT |
| POST | `/auth/login` | Rate-limited |
| GET/PATCH | `/users/profile` | Profile + account stats / update name |
| PATCH | `/users/password` | Verifies current password |
| GET/POST | `/tasks` | List (search/filter/sort/paginate) / create |
| GET | `/tasks/stats` | Aggregate counts + completion rate |
| GET/PUT/DELETE | `/tasks/:id` | Single-task operations |
| GET/POST | `/categories` | List (with task counts) / create |
| PUT/DELETE | `/categories/:id` | Update / delete (detaches tasks) |

List query params: `search`, `status`, `priority`, `category`, `overdue`,
`sort` (`createdAt|dueDate|priority|title`), `order` (`asc|desc`), `page`,
`limit`. All validated and coerced by Joi before hitting the controller.

Every response follows `{ success, message?, data?, errors? }`.

## 5. Key decisions

- **`app.js` / `server.js` split.** The Express app is exported side-effect-free
  so supertest can drive it in-memory; `server.js` owns DB connection, listening,
  and graceful shutdown. This is what makes fast, isolated integration tests
  possible.
- **Ownership enforced in queries.** Every task/category query is scoped by
  `userId`, and a category assigned to a task is verified to belong to the caller.
  Users cannot read or mutate another user's data even with a guessed id.
- **Stats via aggregation, not the page.** The dashboard counters come from a
  dedicated `/tasks/stats` aggregate so they reflect the whole dataset, not just
  the current page of results.
- **Priority sort via `$switch`.** Priority is a string enum; sorting maps it to
  a numeric weight in an aggregation pipeline, then re-hydrates documents so the
  response shape matches the normal `find()` path.
- **Swagger mounted before helmet.** Swagger UI injects an inline bootstrap
  script that a strict CSP would block, so the docs route is registered ahead of
  the global helmet middleware and terminates the response before CSP is applied.
- **Passwords never leave the DB layer.** `select:false` plus a `toJSON`
  transform guarantee the hash is never serialized in a response.

## 6. Security

JWT auth · bcrypt password hashing · Joi input validation · helmet security
headers (incl. CSP) · per-route and global rate limiting · NoSQL-injection
sanitization (`express-mongo-sanitize`) · HTTP parameter pollution guard (`hpp`)
· JSON body size limit · secrets in environment variables, validated on boot.

## 7. Testing

Jest + supertest run the real Express app against an in-memory MongoDB
(`mongodb-memory-server`), so tests exercise routing, validation, auth, and
persistence end-to-end without mocks. Collections are cleared between tests for
isolation. Coverage spans auth, task CRUD + search/filter/sort/pagination/stats,
category rules, cross-user isolation, and profile/password flows.

## 8. Delivery

- **CI:** GitHub Actions runs lint + tests on Node 18 and 20 for every push/PR.
- **Docker:** multi-stage image running as a non-root user with a healthcheck;
  `docker compose up` brings up the app + MongoDB locally.
- **Deploy:** single Render web service (`npm start`) backed by MongoDB Atlas.

## 9. Roadmap

Ideas that would be natural next steps, roughly in priority order:

1. Refresh tokens + token rotation and logout-all.
2. Task activity log / audit trail and soft delete.
3. Recurring tasks and reminder notifications.
4. Full-text search relevance ranking and saved filter presets (server-side).
5. Migrate the frontend to a framework (React/Vue) with the same API.
6. E2E tests (Playwright) and test coverage gates in CI.
7. Structured logging (pino) and request tracing.
