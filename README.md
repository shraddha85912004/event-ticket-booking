# Eventora — Event Ticket Booking System

A full-stack event ticket booking system built test-first (Red → Green → Refactor) as a TDD kata.  
Users can register, log in, browse and filter upcoming events, book tickets with atomic seat checks, and cancel confirmed bookings before an event starts. Administrators can create, edit, and delete events, add seats, and attach event poster images via local disk or Cloudinary storage.

- **Backend:** REST API in Node.js, TypeScript, Express, and Prisma on SQLite with JWT authentication
- **Frontend:** Single-page application in React, TypeScript, Tailwind CSS v4, and Vite
- **Tests:** Jest + Supertest on the backend (441 tests) and Vitest + React Testing Library on the frontend (460 tests)

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [API reference](#api-reference)
- [Getting started](#getting-started)
- [Running the tests](#running-the-tests)
- [Test report](#test-report)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)

---

## Features

**All users**
- Register and log in with JWT authentication; tokens are persisted on the client and attached automatically via an Axios request interceptor.
- Browse all upcoming events sorted soonest-first, complete with poster images, category badges, INR pricing formatted with Indian digit grouping, and live seat counts.
- Filter upcoming events by name, venue, category (`concert`, `conference`, `sports`, `theatre`), date range, and min/max price (validated in rupees, queried in integer paise).
- Book tickets for any upcoming event with available seats. Ticket quantities are validated on both client and server, and booking total is frozen at the ticket price at booking time.
- View booking history in **My Bookings** (newest first) with a server-computed `cancellable` flag and safe confirmation dialog before cancelling and returning seats to inventory.

**Administrators**
- Manage upcoming events from a dedicated **Manage events** table with poster thumbnails and responsive actions.
- Create and edit events through a shared modal form with uniqueness enforcement on `code`, `Upload image` file upload (PNG/JPEG/WebP up to 5 MB inspected from magic bytes), or safe `http(s)` image URL input.
- Add seats to existing events up to the capacity cap (`1,000,000` total seats) and delete events without existing bookings behind confirmation dialogs.
- Receive accessible, auto-dismissing toast notifications for create, update, add-seats, and delete results.

**Throughout**
- Responsive layout across desktop and mobile viewports, including a slide-down mobile navigation drawer.
- Route guards (`ProtectedRoute`, `AdminRoute`) on the client and middleware enforcement (`authenticate`, `requireAdmin`) on the server.
- Consistent `{ error }` JSON error responses produced by centralized Zod and `AppError` handling.

---

## Tech stack

| Layer | Technology |
|---|---|
| API | Node.js, TypeScript (`5.7`), Express (`4.21`) |
| Database | SQLite via Prisma ORM (`6.19`) |
| Auth | JSON Web Tokens (`jsonwebtoken`) and `bcryptjs` password hashing |
| Validation | Zod |
| Uploads | Multer `2.5` with pluggable `LocalDiskStorage` or `CloudinaryStorage` |
| Frontend | React `19`, TypeScript, React Router `7`, Axios, Lucide React |
| Styling | Tailwind CSS `4` (`@tailwindcss/vite`) |
| Build | Vite `6` |
| Backend tests | Jest `29`, `ts-jest`, Supertest, dedicated SQLite `test.db` |
| Frontend tests | Vitest `3`, React Testing Library, `jsdom`, `@vitest/coverage-v8` |

---

## Architecture

Each backend feature module follows a clean layered architecture where dependencies point inward:

```
routes  →  controller  →  service  →  repository  →  Prisma / SQLite
 (HTTP)    (Zod/res)      (rules)     (DB access)
```

- **Routes** wire middleware (`authenticate`, `requireAdmin`, `receiveImage`) and endpoints.
- **Controllers** parse and validate requests with Zod schemas and serialize HTTP responses.
- **Services** enforce business rules (e.g., booking only upcoming events within available seats, locking price at booking time, atomic conditional seat reservation/release, and only allowing owners to cancel before `startsAt`) using an injected `Clock` so time-sensitive behaviour is deterministic in tests.
- **Transactions:** Booking creation, seat additions, and cancellations execute inside Prisma transactions (`runInTransaction`) with write-first conditional `updateMany` predicates so concurrent requests never overbook or double-cancel.
- **Pluggable Image Storage:** Upload handling validates PNG, JPEG, and WebP signatures by inspecting raw file bytes (`detectImageType`), then persists via `ImageStorage` (`LocalDiskStorage` for local development or `CloudinaryStorage` when `STORAGE_DRIVER=cloudinary`).

```
backend/
├── prisma/                 # schema.prisma, migrations, seed.ts
├── src/
│   ├── app.ts              # Express app factory (accepts clock & imageStorage deps)
│   ├── server.ts           # HTTP server entrypoint
│   ├── config/             # env, storage driver config, upload limits
│   ├── db/                 # prisma singleton, runInTransaction helper
│   ├── errors/             # AppError hierarchy (400, 401, 403, 404, 409, 413, 415)
│   ├── middleware/         # authenticate, requireAdmin, errorHandler
│   ├── utils/              # Clock, bcrypt password helper, JWT sign/verify
│   └── modules/
│       ├── auth/           # register, login
│       ├── events/         # CRUD, search, add-seats, imageUrl validator
│       ├── bookings/       # book, list mine, cancel
│       └── uploads/        # multer upload, byte sniffing, disk/Cloudinary drivers
└── tests/
    ├── helpers/            # auth, db reset, factories, fixtures
    ├── integration/        # Supertest specs per endpoint
    └── unit/               # middleware, storage config/drivers, image helpers

frontend/
├── public/events/          # Bundled demo event poster images
└── src/
    ├── api/                # Axios client + auth, events, bookings, admin, uploads modules
    ├── auth/               # AuthContext, AuthProvider, storage & login/register helpers
    ├── components/         # Navbar, SearchBar, EventCard, EventForm, ImageUpload, Toast, ...
    ├── events/             # Search filter serializers, form mappers, imageUrl & seat helpers
    ├── pages/              # LoginPage, RegisterPage, EventsPage, MyBookingsPage, AdminEventsPage
    ├── routes/             # AppRoutes, ProtectedRoute, AdminRoute
    ├── types/              # Shared TypeScript API contracts
    ├── utils/              # INR currency formatter & paise parser, date-time formatter
    └── tests/              # Vitest unit, component, route, and page specs
```

---

## API reference

Base URL: `http://localhost:4000/api`. All routes except `/health` and `/auth/*` require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | API health check (`{ "status": "ok" }`) |
| POST | `/auth/register` | Public | Register a new `USER` account and return `{ user, token }` |
| POST | `/auth/login` | Public | Authenticate credentials and return `{ user, token }` |
| GET | `/events` | User | List all upcoming events ordered soonest first |
| GET | `/events/search` | User | Filter upcoming events by `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| POST | `/events` | Admin | Create a new event (`201`, rejects duplicate `code` with `409`) |
| PUT | `/events/:id` | Admin | Update editable event details (keeps current `imageUrl` if omitted, clears if `null`/`""`) |
| DELETE | `/events/:id` | Admin | Delete an event (`409` if bookings exist) |
| POST | `/events/:id/add-seats` | Admin | Increment `seatsAvailable` (`{ "seats": n }`, capped at `1,000,000` total) |
| POST | `/events/:id/book` | User | Atomically reserve seats and create a confirmed booking (`{ "tickets": n }`) |
| GET | `/bookings/me` | User | List caller's bookings newest first with event summary and `cancellable` flag |
| POST | `/bookings/:id/cancel` | User | Cancel own upcoming `CONFIRMED` booking and release seats back to the event |
| POST | `/uploads` | Admin | Upload an `image` file (`multipart/form-data`, PNG/JPEG/WebP ≤ 5 MB) returning `{ "url": ... }` |

Each event has a unique `id` (CUID) and `code`, plus `name`, `venue`, `category`, `startsAt` (ISO UTC date-time), `price` (integer paise), `seatsAvailable`, and an optional `imageUrl`.

Every error uses the same JSON shape, `{ "error": "..." }`, with matching HTTP status codes: `400` for validation errors, `401` when unauthenticated, `403` for non-admin access or cancelling another user's booking, `404` when a record doesn't exist, `409` for duplicate codes/emails, insufficient seats, started events, or deleting events with bookings, `413` for uploads over 5 MB, and `415` for unsupported file types.

---

## Getting started

### Prerequisites

- Node.js 20 or newer, and npm
- Git

### 1. Clone

```bash
git clone https://github.com/shraddha85912004/event-ticket-booking.git
cd event-ticket-booking
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env          # on Windows PowerShell: copy .env.example .env
```

Edit `backend/.env` if needed:

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `4000` | API port |
| `DATABASE_URL` | `file:./dev.db?connection_limit=1&socket_timeout=15` | SQLite database file |
| `JWT_SECRET` | — | **Set a strong random secret string** |
| `JWT_EXPIRES_IN_SECONDS` | `3600` | JWT lifetime in seconds |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin(s) |
| `STORAGE_DRIVER` | `local` | `local` (`UPLOAD_DIR`) or `cloudinary` (`CLOUDINARY_*`) |
| `SEED_DEMO_IMAGES` | `true` | Attach bundled `/events/` posters when seeding |

Create the database, load demo users/events, and start the API:

```bash
npx prisma migrate deploy     # creates dev.db and applies migrations
npm run db:seed               # adds admin/user accounts and 6 sample events
npm run dev                   # http://localhost:4000
```

### 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env          # sets VITE_API_URL=http://localhost:4000/api
npm run dev                   # http://localhost:5173
```

### 4. Log in

- **Admin:** `admin@eventora.dev` / `Admin@12345`
- **User:** `user@eventora.dev` / `User@12345` (or register a new account from `/register`)

### Production build

```bash
cd backend  && npm run build && npm start
cd frontend && npm run build              # output in frontend/dist
```

---

## Running the tests

### Backend

Integration tests run against a dedicated SQLite test database (`backend/prisma/test.db`), which is reset between tests. Ensure migrations are applied before running Jest:

```bash
cd backend
DATABASE_URL="file:./test.db" npx prisma migrate deploy
npm test                  # all 23 Jest suites (441 tests)
npm run test:coverage     # with coverage report
```

> On Windows PowerShell, set the test DB URL with `$env:DATABASE_URL="file:./test.db"; npx prisma migrate deploy`.

### Frontend

```bash
cd frontend
npm run lint
npm run build
npm test                  # all 38 Vitest files (460 tests)
npm run test:coverage     # with v8 coverage report
```

### TDD workflow

Every feature was built Red → Green → Refactor, visible across the commit history:

```text
test(auth): add failing tests for login credentials          <- RED
feat(auth): implement POST /api/auth/login with JWT          <- GREEN
refactor(auth): omit navbar on auth routes and tighten card  <- REFACTOR
```

---

## Test report

All tests below were verified on the `dev` branch.

### Backend — Jest & Supertest (`jest --coverage --runInBand`)

```
Test Suites: 23 passed, 23 total
Tests:       441 passed, 441 total
```

**Coverage**

| Statements | Branches | Functions | Lines |
|---|---|---|---|
| **96.88%** | **82.06%** | **99.09%** | **96.72%** |

| Module | Statements | Lines |
|---|---|---|
| `src/modules/auth` | 100% | 100% |
| `src/modules/bookings` | 98.79% | 98.64% |
| `src/modules/events` | 97.16% | 96.96% |
| `src/modules/uploads` | 97.26% | 97.01% |
| `src/modules/uploads/storage` | 100% | 100% |
| `src/middleware` | 85.00% | 85.00% |

The only uncovered paths are defensive fallback branches in `errorHandler.ts` and environment-branch helpers in `clock.ts` and `env.ts`.

### Frontend — Vitest & React Testing Library (`vitest run --coverage`)

```
Test Files  38 passed (38)
     Tests  460 passed (460)
```

**Coverage**

| Statements | Branches | Functions | Lines |
|---|---|---|---|
| **95.95%** | **94.89%** | **94.40%** | **95.95%** |

| Directory | Statements | Lines |
|---|---|---|
| `src/auth` | 100% | 100% |
| `src/events` | 100% | 100% |
| `src/pages` | 100% | 100% |
| `src/routes` | 100% | 100% |
| `src/utils` | 100% | 100% |
| `src/components` | 93.09% | 93.09% |
| `src/api` | 91.39% | 91.39% |

The lowest coverage is in `src/api/auth.ts` (mocked at the API boundary in `LoginPage` / `RegisterPage` integration specs) and responsive mobile drawer interactions in `Navbar.tsx`.

---

## Screenshots

### Authentication

| Login | Register |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Register](docs/screenshots/register.png) |

### Upcoming events & search

![Upcoming events](docs/screenshots/events.png)

![Search results](docs/screenshots/search.png)

### Ticket booking & My Bookings

| Book tickets modal | My Bookings |
|---|---|
| ![Book tickets modal](docs/screenshots/book-modal.png) | ![My Bookings](docs/screenshots/bookings.png) |

### Admin — Manage events

![Manage events](docs/screenshots/admin.png)

| Add event (with image upload) | Add seats | Delete confirmation |
|---|---|---|
| ![Add event](docs/screenshots/admin-add.png) | ![Add seats](docs/screenshots/admin-seats.png) | ![Delete confirmation](docs/screenshots/admin-delete.png) |

### Mobile layout

<img src="docs/screenshots/mobile.png" alt="Mobile view" width="320" />

---

## My AI Usage

### Tools I used

- **Claude (Anthropic)** — used for planning the project structure, writing Red-Green TDD test suites, backend transaction logic, frontend state/routing, and upload/toast features.
- **ChatGPT (OpenAI)** — used for the Eventora visual redesign and UI polish pass.

Every commit where an AI assistant contributed carries a `Co-authored-by` trailer naming the tool. The session links are recorded in [PROMPTS.md](PROMPTS.md) and [`prompts/sessions.md`](prompts/sessions.md).

### How I used them

- **Architecture & TDD workflow:** I used Claude to design the modular backend layout (`routes -> controller -> service -> repository`), injected `Clock`, and database schema, writing failing Supertest/Jest specs first (`test(...): ...`) before writing the green implementation (`feat(...): ...`).
- **Concurrency & validation:** I used Claude to structure atomic Prisma transactions (`updateMany` preconditions inside `runInTransaction`), magic-byte MIME verification for uploaded images, and deterministic rupee/paise conversion helpers on the frontend.
- **Frontend & UI polish:** After building and test-driving the functional React pages and components, I used ChatGPT to refine the typography, violet/indigo theme, sticky admin action column, floating-ticket loader, and mobile navigation drawer without breaking any existing accessibility roles or tests.

### Reflection

- Using AI tools sped up boilerplate setup, edge-case brainstorming (like case-insensitive emails, integer paise bounds, stale search race guards, and focus restoration in accessible dialogs), and UI styling significantly.
- At the same time, treating AI suggestions as proposals rather than finished code mattered just as much: I ran the backend and frontend test suites at every step, fixed environment-specific issues (such as SQLite hook timeouts, Windows file locks, and supporting bundled `/events/` poster paths alongside `/uploads/`), and reviewed every diff before committing.
- Following strict Red-Green TDD kept the refactoring and UI redesign safe—whenever styling or component structure changed, the 900 automated backend and frontend tests caught regressions immediately.
