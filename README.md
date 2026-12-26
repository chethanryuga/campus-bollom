# CampusBloom (CampusPulse) — Integrated College Management Portal

Full-stack college management application combining **CampusBloom's vibrant UI & modules** with **React (Vite) + Tailwind CSS**, **Recharts**, **Node.js + Express REST API**, **PostgreSQL + Prisma**, **JWT login**, and **bcrypt password hashing**.

> **Important:** All seeded accounts, fees, receipts, and results are fictional. Keep secrets in `.env` files only (never commit `.env`).

## Project Structure

```text
/client   React (Vite) + Tailwind CSS + Recharts + CampusBloom UI
/server   Express REST API + Prisma ORM (PostgreSQL) + integration tests
```

## Features Included

- **Roles:** `ADMIN`, `FACULTY`, `STUDENT`, `COORDINATOR` — enforced on the server for every route.
- **Dashboard:** CampusBloom hero banner, role-aware pastel KPI cards, **Recharts** attendance trend bar chart, quick actions, upcoming assignments, and weekly schedule.
- **People & Profiles:** Student/faculty profiles (reg no, department, course, semester, class, role), search, CSV export, Admin add & confirm delete.
- **Academic Setup (`ADMIN`):** Departments, courses, semesters, class groups, and subject/faculty mapping (reassign & confirm delete).
- **Timetable:** Conflict-checked weekly schedule (server rejects overlapping class, faculty, or room slots); Admin add/edit/delete with confirm dialog.
- **Attendance:** Subject & date marking (`PRESENT`, `ABSENT`, `LATE`), "Mark all present", batch upsert, live percentage `(present + late) / conducted × 100` (handles zero classes as `—` / `null`), CSV export.
- **Assignments:** Publish coursework, delete with confirm, progress tracking, student HTTP(S) link submission & updates, Open/Submitted/Overdue badges.
- **Fees & Receipts (`ADMIN` & `STUDENT`):** Fee heads, due/paid/outstanding KPIs, simulated payments with receipt references (no real payments), confirm delete, CSV export.
- **Exams & Results:** Schedule exams, marks entry (bounded `0..maxMarks`), confirm-lock publishing once full roster is marked, student view limited to own published results.
- **Bloom Assistant (FAQ Chatbot):** Clearly labelled **rule-based demo assistant** by default. Automatically uses **Gemini** only when `GEMINI_API_KEY` is set in `server/.env`, sending **only** the logged-in user's own scoped data (falls back safely to rule-based mode on error).

## Setup

### 1. Environment Variables

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Set `DATABASE_URL` (PostgreSQL), `JWT_SECRET` (long random string), and optionally `GEMINI_API_KEY` in `server/.env`.

### 2. Install, Push Schema & Seed

> PowerShell blocks `npm.ps1` on some systems; use `npm.cmd`.

```powershell
cd server
npm.cmd install
npm.cmd run db:push
npm.cmd run db:seed

cd ..\client
npm.cmd install
```

### 3. Run Development Servers

```powershell
# Terminal 1 (API: http://localhost:5000)
cd server
npm.cmd run dev

# Terminal 2 (UI: http://localhost:5173)
cd client
npm.cmd run dev
```

*(If using the local portable PostgreSQL helper created during setup, run `server/scripts/start-local-pg.ps1`.)*

## Demo Logins (Fictional Seed Data)

Password is defined in `server/prisma/seed.js` (`process.env.SEED_DEMO_PASSWORD || 'Demo@1234'`):

| Role | Email |
| --- | --- |
| `ADMIN` | `admin@campuspulse.edu` |
| `COORDINATOR` | `coordinator@campuspulse.edu` |
| `FACULTY` | `faculty@campuspulse.edu` |
| `STUDENT` | `student@campuspulse.edu` |

## Automated Tests (All 5 Rules + Modules)

```powershell
cd server
npm.cmd test
```

Covers:
1. Student sees only own profile, attendance, fees, submissions, and published results (no `passwordHash` leaked).
2. Faculty marks attendance only for assigned subjects; students blocked.
3. Attendance percentage = `(present + late) / conducted × 100`, returns `null` for zero classes.
4. Admin maps faculty and timetable with conflict rejection; non-admins blocked.
5. Server enforces authentication (`401`) and role checks (`403`) across protected routes.
6. Unsafe assignment URL rejection (`javascript:`) and role-scoped FAQ chatbot.

## Deployment Steps

1. Provision a managed PostgreSQL database (e.g. Neon, Supabase, Render Postgres).
2. Deploy `/server` as a Node service with `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, and optional `GEMINI_API_KEY`. Run `npx prisma db push && npm run db:seed` once (or use a private admin seed).
3. Build `/client` (`npm run build`) with `VITE_API_URL=https://your-api-domain/api` and deploy `client/dist` (Vercel, Netlify, or Render Static Site).
4. Enable HTTPS and keep all secrets in platform environment variables — never commit `.env`.
