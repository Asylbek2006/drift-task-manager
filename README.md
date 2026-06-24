# Drift — Task Manager

A full-stack task management application built for the Industrial Practice course (PP 2305) at Astana IT University. REST API on Node.js/Express/MongoDB, with a responsive vanilla JS frontend (light/dark mode, Local Storage persistence).

> Looking for OS-specific instructions (Windows / macOS / Linux), troubleshooting, and a manual test checklist? See **[SETUP_GUIDE.md](./SETUP_GUIDE.md)**.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3 (custom properties, responsive Grid/Flexbox), vanilla JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Validation | Joi |

---

## Project Structure

```
drift-task-manager/
├── config/
│   ├── db.js              # MongoDB connection
│   └── seed.js             # Demo data seeder
├── controllers/            # Route handler logic
├── middleware/
│   ├── auth.js              # JWT route protection
│   ├── validate.js          # Joi schemas
│   └── errorHandler.js      # Global error handler
├── models/                 # Mongoose schemas: User, Task, Category
├── routes/                  # Express routers
├── public/                  # Frontend (served statically by Express)
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── server.js                # App entry point
├── .env.example
└── package.json
```

---

## Quick Start

### 1. Prerequisites

- **Node.js v18+** — check with `node -v`
- **MongoDB** — either a free [MongoDB Atlas](https://mongodb.com/atlas) cluster or a local MongoDB install

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

Open `.env` and fill in real values:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/taskmanager?retryWrites=true&w=majority
JWT_SECRET=replace_this_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5000
```

| Variable | Description |
|---|---|
| `PORT` | Port the server listens on |
| `NODE_ENV` | `development` or `production` |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random string used to sign tokens — never reuse a dev value in production |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `CLIENT_ORIGIN` | Allowed CORS origin |

### 4. (Optional) Seed demo data

```bash
npm run seed
```

Creates a demo user with sample tasks and categories:

```
Email:    demo@drift.app
Password: Demo1234
```

### 5. Run the server

```bash
npm run dev      # development — auto-restarts on file changes (nodemon)
npm start        # production mode
```

Open **http://localhost:5000** — Express serves both the API (`/api/*`) and the frontend from the same port.

---

## Verifying It Works

**In the browser:**
1. Sign up or log in with the demo account.
2. Create, edit, and delete a few tasks.
3. Try search, status/priority filters, and pagination.
4. Toggle dark mode and refresh — the theme and filters should persist.

**Via the API directly:**

```bash
# Linux / macOS
chmod +x api_test.sh
./api_test.sh
```

```powershell
# Windows PowerShell
powershell -ExecutionPolicy Bypass -File api_test.ps1
```

Both scripts run through register → login → profile → create task → list tasks → confirm a request without a token is rejected with `401`.

Full manual test checklist and OS-specific troubleshooting: **[SETUP_GUIDE.md](./SETUP_GUIDE.md)**.

---

## API Overview

All routes are prefixed with `/api`. Protected routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a new user |
| POST | `/api/auth/login` | Public | Log in, receive a JWT |
| GET | `/api/users/profile` | Protected | Get current user's profile |
| POST | `/api/tasks` | Protected | Create a task |
| GET | `/api/tasks` | Protected | List tasks — supports `search`, `status`, `priority`, `category`, `page`, `limit` |
| GET | `/api/tasks/:id` | Protected | Get a single task |
| PUT | `/api/tasks/:id` | Protected | Update a task |
| DELETE | `/api/tasks/:id` | Protected | Delete a task |
| POST | `/api/categories` | Protected | Create a category |
| GET | `/api/categories` | Protected | List categories |
| PUT | `/api/categories/:id` | Protected | Update a category |
| DELETE | `/api/categories/:id` | Protected | Delete a category |

Example:

```
GET /api/tasks?search=report&status=pending&priority=high&page=1&limit=10
```

Full request/response examples are in the project report (`Drift_Industrial_Practice_Report.docx` / `.pdf`).

---

## Deployment

The backend serves the frontend, so the whole app deploys as a single service.

1. Push this repo to GitHub.
2. Create a free [MongoDB Atlas](https://mongodb.com/atlas) cluster, allow access from `0.0.0.0/0`, and copy the connection string into `MONGO_URI`.
3. On [Render](https://render.com) (or Railway), create a new Web Service from the repo:
   - Build command: `npm install`
   - Start command: `npm start`
   - Add the same environment variables from `.env.example`, with `NODE_ENV=production`.
4. Deploy — the app is reachable at the URL Render assigns.

---

## License

MIT
