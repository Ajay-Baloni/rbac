# RBAC Task Manager

A full-stack Task & Project Management app built to demonstrate Role-Based Access Control with three distinct roles: **Admin**, **Manager**, and **User**.

## Tech Stack

- **Frontend**: Vite + React, React Router, Axios (each page makes its own API calls — no centralized API layer, no data-fetching library)
- **UI**: Tailwind CSS v4 + [shadcn/ui](https://ui.shadcn.com) (Radix primitives) for every component — sidebar, forms, tables, dialogs, badges. Light/dark theme via shadcn's own token system with a persisted toggle.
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
    prisma/            # schema.prisma, migrations (roles are seeded by a migration, not a script)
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
      context/AuthContext.jsx, ThemeContext.jsx
      components/ui/          # shadcn components (button, input, table, sidebar, ...)
      components/           # ProtectedRoute, RoleRoute, AppSidebar, Layout, Spinner, charts, status badges
      pages/                   # each page owns its own axios calls
```

Frontend components are wired through the shadcn CLI (`components.json`, `@/` import alias). To add another shadcn component: `cd frontend && npx shadcn@latest add <name>`.

## Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env   # fill in DATABASE_URL (Neon) and JWT_SECRET
npx prisma migrate dev   # also creates the ADMIN/MANAGER/USER role rows
npm run dev             # http://localhost:4000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev             # http://localhost:5173
```

`frontend/.env` already points `VITE_API_URL` at `http://localhost:4000/api`; change it if your backend runs elsewhere.

## First Admin Account

There's no seed script and no demo accounts — new signups via the Register page always start as `USER` (no self-service privilege escalation). That means the very first account has nobody to promote it to Admin from the UI, so bootstrap one manually after registering:

```bash
cd backend
npx prisma studio
```

Open the `User` table, find your account, and set its `roleId` to the `Role` row where `name = "ADMIN"` (roles are created automatically by the migrations — see Setup above). From then on, use that Admin account's Users page to promote everyone else normally.

## API Overview

- `POST /api/auth/register` / `login` / `logout` / `reset-password`, `GET /api/auth/me`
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
- **Password reset is a demo-scope simplification**: there's no email provider wired up, so `/api/auth/reset-password` takes email + new password directly (behind the login rate limiter) instead of mailing an expiring token. This is not the pattern to use with real users — a production build needs a mailed, single-use reset token so only the mailbox owner can complete the reset.
