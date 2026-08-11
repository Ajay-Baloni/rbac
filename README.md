# RBAC Task Manager

A full-stack Task & Project Management app built to demonstrate Role-Based Access Control with three distinct roles: **Admin**, **Manager**, and **User**.

## Tech Stack

- **Frontend**: Vite + React, React Router, Axios (each page makes its own API calls — no centralized API layer, no data-fetching library)
- **Backend**: Node.js + Express, layered into routes / controllers / middleware / validators
- **Database**: PostgreSQL (Neon), accessed via Prisma ORM
- **Auth**: JWT stored in an httpOnly cookie, bcrypt password hashing

## Use Case

Admins manage users and their roles. Managers create projects and assign tasks to team members. Users see and update only the tasks assigned to them. This gives a natural, easy-to-demo split of permissions across the three roles.

## Roles & Permissions

| Action | Admin | Manager | User |
|---|---|---|---|
| Manage users (change role / activate / deactivate) | ✅ | ❌ | ❌ |
| Create/edit/delete any project | ✅ | ✅ (own projects only) | ❌ |
| View projects | all | own + managed | only ones they have a task in |
| Create/assign/delete tasks | ✅ | ✅ (within own projects) | ❌ |
| Update status / comment on own assigned task | ✅ | ✅ | ✅ |
| Edit task title/description/priority/assignee | ✅ | ✅ (own projects) | ❌ |

All of the above is enforced **server-side** (Express middleware + per-resource ownership checks in controllers). The frontend's route guards only hide navigation/UI — they are not the security boundary.

## Project Structure

```
rbac/
  backend/
    prisma/            # schema.prisma, migrations, seed.js
    src/
      config/          # Prisma client
      middleware/       # auth, role, validation, error handling
      validators/        # zod schemas
      controllers/        # business logic per resource
      routes/               # route -> middleware -> controller wiring
      utils/                 # jwt, password hashing, asyncHandler
    server.js
  frontend/
    src/
      api/axiosClient.js  # shared axios instance only (baseURL + credentials)
      context/AuthContext.jsx
      components/           # ProtectedRoute, RoleRoute, Navbar, Layout
      pages/                   # each page owns its own axios calls
```

## Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env   # fill in DATABASE_URL (Neon) and JWT_SECRET
npx prisma migrate dev --name init
npm run seed
npm run dev             # http://localhost:4000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev             # http://localhost:5173
```

`frontend/.env` already points `VITE_API_URL` at `http://localhost:4000/api`; change it if your backend runs elsewhere.

## Demo Accounts

Seeded by `npm run seed` (password is the same for all three):

| Role | Email | Password |
|---|---|---|
| Admin | admin@example.com | Password123! |
| Manager | manager@example.com | Password123! |
| User | user@example.com | Password123! |

New signups via the Register page always start as `USER` — no self-service privilege escalation. Promote an account to Manager/Admin from the Users page while logged in as Admin.

## API Overview

- `POST /api/auth/register` / `login` / `logout`, `GET /api/auth/me`
- `GET /api/users` (Admin), `GET /api/users/assignable` (Admin/Manager), `PATCH /api/users/:id/role`, `PATCH /api/users/:id/status`
- `GET/POST /api/projects`, `PATCH/DELETE /api/projects/:id`
- `GET/POST /api/tasks`, `PATCH/DELETE /api/tasks/:id`
- `GET/POST /api/tasks/:taskId/comments`

Every list endpoint scopes results by the caller's role/ownership server-side; mutating endpoints validate their body with zod and return `400`/`403`/`404` with a consistent `{ error }` shape on failure.

## Security Notes

- Passwords hashed with bcrypt; JWTs signed with a server-side secret and stored in an httpOnly, sameSite cookie (never exposed to JS).
- CORS locked to the frontend origin with `credentials: true`.
- `helmet` for standard security headers; rate limiting on the login endpoint.
- All mutating requests validated with zod before hitting a controller.
- Prisma parameterizes all queries — no raw SQL string interpolation.
