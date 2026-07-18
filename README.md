# Drift — Task Manager

A full-stack task manager with JWT auth, categories, due dates, search/filter/sort,
pagination, dashboard analytics, and a light/dark responsive UI. Built as a
production-shaped project: security-hardened API, automated tests, OpenAPI docs,
Docker, and CI.

<p align="left">
  <img alt="Node" src="https://img.shields.io/badge/Node-18%2B-339933?logo=node.js&logoColor=white">
  <img alt="Express" src="https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white">
  <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white">
  <img alt="Tests" src="https://img.shields.io/badge/tests-35%20passing-brightgreen">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-blue">
</p>

> **Live demo:** _add your Render URL here_ · **API docs:** `/api/docs` · **Demo login:** `demo@drift.app` / `Demo1234`

---

## Highlights

- 🔐 **Auth & security** — JWT + bcrypt, helmet (CSP), rate limiting, NoSQL-injection
  sanitization, HPP protection, Joi validation, env-based secrets.
- ✅ **Rich task model** — status, priority, **due dates**, **overdue** detection,
  and **categories** with colors.
- 🔎 **List that scales** — keyword search, status/priority/category/overdue filters,
  4 sort modes, and pagination — all validated server-side.
- 📊 **Real analytics** — a dedicated aggregate endpoint powers dashboard counters
  and a completion-rate bar (accurate across the whole dataset, not just one page).
- 👤 **Profile page** — account info, stats, rename, and change-password flow.
- 🎨 **Polished UX** — mobile-first, light/dark theme, custom modals, toasts;
  every control does something (no dead buttons). Theme and filters persist in
  Local Storage.
- 🧪 **Tested & documented** — 35 integration tests against an in-memory MongoDB,
  interactive OpenAPI docs, Docker, and GitHub Actions CI.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3 (custom properties, responsive grid), vanilla JS (SPA) |
| Backend | Node.js, Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT (`jsonwebtoken`) + `bcryptjs` |
| Validation | Joi |
| Security | helmet, express-rate-limit, express-mongo-sanitize, hpp |
| Docs | OpenAPI 3 + Swagger UI |
| Tests | Jest, supertest, mongodb-memory-server |
| Tooling | ESLint, Prettier, Docker, GitHub Actions |

---

## Project Structure

```
drift-task-manager/
├── app.js                  # Express app (exported for tests — no side effects)
├── server.js               # Bootstrap: DB connect, listen, graceful shutdown
├── config/
│   ├── env.js              # Validated environment config
│   ├── db.js              # MongoDB connection
│   ├── swagger.js          # OpenAPI 3 document
│   └── seed.js             # Demo data seeder
├── controllers/            # auth, user, task, category
├── middleware/
│   ├── auth.js             # JWT route guard
│   ├── validate.js         # Joi schemas + validator factory
│   ├── security.js         # helmet, rate limiters, sanitizers
│   └── errorHandler.js     # 404 + global error handler
├── models/                 # User, Task, Category (schemas, indexes, hooks)
├── routes/                 # Express routers
├── utils/                  # asyncHandler, ApiError
├── public/                 # Frontend SPA (index.html, styles.css, app.js)
├── tests/                  # Jest + supertest integration tests
├── docs/TECHNICAL_SPEC.md  # Architecture & decisions
├── Dockerfile · docker-compose.yml
└── .github/workflows/ci.yml
```

See **[docs/TECHNICAL_SPEC.md](docs/TECHNICAL_SPEC.md)** for architecture and design decisions.

---

## Quick Start

### Prerequisites
- **Node.js 18+**
- **MongoDB** — a free [MongoDB Atlas](https://mongodb.com/atlas) cluster or local install

### Run locally
```bash
npm install
cp .env.example .env      # then fill in MONGO_URI and JWT_SECRET
npm run seed              # optional: demo user + sample tasks
npm run dev               # http://localhost:5000
```

Express serves both the API (`/api/*`) and the frontend from the same port.
Open **http://localhost:5000** and log in with `demo@drift.app` / `Demo1234`
(or click **Try the demo account**).

### Run with Docker
```bash
docker compose up --build   # app + MongoDB → http://localhost:5000
```

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start with nodemon (auto-reload) |
| `npm start` | Start in production mode |
| `npm run seed` | Seed demo user, categories, and tasks |
| `npm test` | Run the Jest/supertest suite |
| `npm run test:coverage` | Tests with a coverage report |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |

---

## API

Interactive docs (try requests in the browser): **`/api/docs`** ·
Raw OpenAPI: **`/api/docs.json`**

All routes are under `/api`. Protected routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register, receive a JWT |
| POST | `/api/auth/login` | Public | Log in, receive a JWT |
| GET | `/api/users/profile` | 🔒 | Current user + account stats |
| PATCH | `/api/users/profile` | 🔒 | Update display name |
| PATCH | `/api/users/password` | 🔒 | Change password |
| GET | `/api/tasks` | 🔒 | List — `search`, `status`, `priority`, `category`, `overdue`, `sort`, `order`, `page`, `limit` |
| GET | `/api/tasks/stats` | 🔒 | Aggregate counts + completion rate |
| POST | `/api/tasks` | 🔒 | Create a task |
| GET/PUT/DELETE | `/api/tasks/:id` | 🔒 | Read / update / delete a task |
| GET | `/api/categories` | 🔒 | List categories with task counts |
| POST | `/api/categories` | 🔒 | Create a category |
| PUT/DELETE | `/api/categories/:id` | 🔒 | Update / delete a category |

**Example**
```
GET /api/tasks?search=report&status=pending&priority=high&sort=dueDate&order=asc&page=1&limit=10
```

<details>
<summary>Sample request &amp; response</summary>

```bash
curl -X POST http://localhost:5000/api/tasks \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{ "title": "Finish API docs", "priority": "high", "dueDate": "2026-07-10" }'
```
```json
{
  "success": true,
  "message": "Task created successfully",
  "data": {
    "task": {
      "_id": "665f…",
      "title": "Finish API docs",
      "status": "pending",
      "priority": "high",
      "dueDate": "2026-07-10T00:00:00.000Z",
      "isOverdue": false,
      "category": null
    }
  }
}
```
</details>

---

## Testing

```bash
npm test
```

The suite boots the real Express app against an in-memory MongoDB and covers
auth, task CRUD, search/filter/sort/pagination, stats, category rules, cross-user
isolation, and profile/password flows — no mocks, full request→DB round trips.

---

## Screenshots

> _Add screenshots to `docs/screenshots/` and embed them here (dashboard, task
> modal, profile, dark mode). GitHub renders them inline._

---

## Deployment (Render)

The backend serves the frontend, so the app deploys as a single web service.

1. Push to GitHub.
2. Create a free [MongoDB Atlas](https://mongodb.com/atlas) cluster; allow access
   from `0.0.0.0/0`; copy the connection string.
3. On [Render](https://render.com), create a **Web Service** from the repo:
   - Build: `npm install`
   - Start: `npm start`
   - Env vars: `MONGO_URI`, `JWT_SECRET`, `NODE_ENV=production`, `CLIENT_ORIGIN=<your-url>`
4. Deploy, then optionally run the seed once against the production DB.

---

## License

MIT — see [LICENSE](LICENSE).
