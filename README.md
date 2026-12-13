# StagePass — Event Ticket Booking System

A full-stack, Test-Driven Development (TDD) Event Ticket Booking System built with **Node.js 20, TypeScript, Express, PostgreSQL 16, Prisma ORM, React 18, Vite, and Tailwind CSS 3**, following the [Event Ticket Booking System Specification](Event%20Ticket%20Booking%20System%20%E2%80%93%20PRD,%20SRS,%20Technical%20Design%20%26%20API%20Specification.md).

---

## Features

- **Authentication & RBAC**: User registration (forced `USER` role, case-insensitive unique email, bcrypt password hashing cost ≥ 10, strength validation) and HS256 JWT login, protected routes, `ADMIN` role guards, and 10 req/min rate limiting on `/api/auth/*`.
- **Event Management (Admin)**: Create, partial update, soft delete (preserving booking history and reserving `eventCode`), and atomic `add-seats` operations with PostgreSQL `CHECK` constraints (`price_cents >= 0`, `total_seats >= 0`, `0 <= seats_available <= total_seats`).
- **Public Event Discovery & Search**: Guests can browse upcoming events (`/`, `/events`, `/events/:id`) without logging in. Includes hero search, 7 category shortcuts (`Concerts`, `Sports`, `Theatre`, `Conferences`, `Movies & Shows`, `Arts & Culture`, `Others`), city filter, date/price ranges, sorting, and `pg_trgm` GIN indexes (`includePast=true` requires `ADMIN`).
- **Auth-Gated Booking & Redirect Preservation**: Clicking `Book Now` as a guest redirects to `/login?redirect=/events/:id&tickets=N` (or `/register` / `/signup`) preserving selected event and ticket quantity across sign-in.
- **Admin Control Center**: Create/edit/soft-delete events (`/admin`, `/admin/events/new`, `/admin/events/:id/edit`), add seats, view platform statistics (`GET /api/admin/stats`), inspect all customer bookings (`GET /api/admin/bookings`), and manage dynamic event categories (`POST/PATCH /api/categories`).
- **StagePass Light/Dark Commercial UI**: StagePass ticket-inspired brand identity with light white/navy/electric-blue default theme plus dark mode toggle, responsive mobile navigation, event detail pages, skeleton loaders, toast notifications, and accessible modal focus traps.
- **Concurrency-Safe Booking Engine**: Atomic conditional `UPDATE` inside a Prisma transaction prevents overselling under parallel load; snapshots booking-time `unitPrice` and `totalPrice`.
- **Atomic Cancellation**: `SELECT ... FOR UPDATE` row-level lock prevents double-cancellation seat inflation; enforces ownership (`403 NOT_BOOKING_OWNER`), start-time cutoff (`409 EVENT_STARTED`), and supports cancelling confirmed bookings of soft-deleted events prior to event start.
- **Responsive Commercial SPA**: StagePass platform design matching the white/navy/electric-blue design system with light/dark mode toggle.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Node.js 20, TypeScript (strict), Express 4, Prisma 5, PostgreSQL 16, Zod, JWT (`HS256`), bcrypt, Pino, Helmet, CORS, `express-rate-limit` |
| **Backend Testing** | Jest, ts-jest, Supertest, jest-junit |
| **Frontend** | React 18, Vite 6, TypeScript (strict), Tailwind CSS 3, React Router 6, TanStack Query 5, React Hook Form, Zod, Axios, Lucide Icons |
| **Frontend Testing** | Vitest, React Testing Library, MSW (Mock Service Worker), jsdom |
| **DevOps** | Docker, Docker Compose, GitHub Actions CI |

---

## Architecture Diagram

```
┌───────────────────────────┐    HTTPS / JSON     ┌───────────────────────────────────────────┐    SQL (Prisma)    ┌──────────────────┐
│  React 18 + Vite SPA      │ ──────────────────► │  Express + TypeScript REST API            │ ─────────────────► │  PostgreSQL 16   │
│  (Tailwind CSS, Router,   │ ◄────────────────── │  Routes → Controllers → Services → Repos  │ ◄───────────────── │  Row Locks +     │
│   TanStack Query, Zod)    │     Bearer JWT      │  Auth / Rate Limit / Helmet / Pino        │                    │  CHECK Rules     │
└───────────────────────────┘                     └───────────────────────────────────────────┘                    └──────────────────┘
```

Additional technical documentation:
- [Architecture Overview](docs/architecture.md)
- [Database Design](docs/database-design.md)
- [API Documentation](docs/api-documentation.md)
- [Milestone Progress](PROJECT_PROGRESS.md)

---

## Folder Structure

```
.
├── .github/workflows/ci.yml
├── docker-compose.yml
├── docs/
│   ├── architecture.md
│   ├── database-design.md
│   ├── api-documentation.md
│   └── screenshots/
├── prompts/
├── backend/
│   ├── prisma/ (schema.prisma, migrations/, seed.ts)
│   ├── src/
│   │   ├── app.ts, server.ts, container.ts, config.ts
│   │   ├── domain/ (clock.ts, errors.ts, types.ts)
│   │   ├── middleware/ (auth.ts, errorHandler.ts, requestId.ts, validate.ts)
│   │   ├── modules/ (auth/, events/, bookings/, categories/, admin/)
│   │   └── utils/ (logger.ts)
│   └── tests/ (unit/, integration/, concurrency/, helpers/)
└── frontend/
    └── src/ (api/, components/, context/, features/, hooks/, layouts/, pages/, routes/, test/, types/, utils/)
```

---

## Prerequisites

- **Node.js** `>= 20` and **npm**
- **Docker** & **Docker Compose** (or local PostgreSQL 16+)
- **Git**

---

## Local Development Setup

### 1. Start PostgreSQL

```bash
docker compose up -d db
```

Create the dedicated test database (one-time):

```bash
docker exec tbs-postgres psql -U postgres -c "CREATE DATABASE ticketing_test;"
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate deploy
npm run seed          # creates admin + Appendix A sample events (idempotent)
npm run dev           # http://localhost:4000
```

To also apply migrations to the test database:

```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ticketing_test npx prisma migrate deploy
```

### 3. Frontend Setup

```bash
cd frontend
cp .env.example .env   # VITE_API_URL=http://localhost:4000/api
npm install
npm run dev            # http://localhost:5173
```

---

## Docker Compose Full-Stack Setup

Build and start PostgreSQL, the backend API (auto-running `prisma migrate deploy`), and the Nginx-served React frontend:

```bash
docker compose up -d --build
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000/api/health`

To seed sample events and the default admin user inside Docker:

```bash
docker compose exec backend npx tsx prisma/seed.ts
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Example |
| --- | --- | --- |
| `DATABASE_URL` | Primary PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/ticketing` |
| `TEST_DATABASE_URL` | Dedicated PostgreSQL DB for Jest integration/concurrency tests | `postgresql://postgres:postgres@localhost:5432/ticketing_test` |
| `JWT_SECRET` | Secret key for HS256 JWT signing (≥ 16 chars) | `change-me-long-random-string` |
| `JWT_EXPIRES_IN` | Access token lifetime | `1h` |
| `BCRYPT_COST` | bcrypt salt rounds (`10`–`12`) | `10` |
| `CORS_ORIGIN` | Allowed frontend origin(s) | `http://localhost:5173` |
| `ADMIN_EMAIL` | Admin email created by `npm run seed` | `admin@example.com` |
| `ADMIN_PASSWORD` | Admin password created by `npm run seed` | `ChangeMe123` |
| `PORT` | Backend HTTP port | `4000` |

### Frontend (`frontend/.env`)

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Backend API base URL | `http://localhost:4000/api` |

---

## API Endpoints Summary

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Register a `USER` account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/auth/me` | Protected | Get authenticated user profile |
| `GET` | `/api/categories` | Public | List active event categories (`includeInactive=true` for Admin) |
| `POST` | `/api/categories` | Admin | Create a new category |
| `PATCH` | `/api/categories/:slug` | Admin | Update category name/order/visibility |
| `GET` | `/api/events` | Public | List upcoming events (paginated, sorted) |
| `GET` | `/api/events/cities` | Public | List available upcoming event cities |
| `GET` | `/api/events/search` | Public | Search & filter upcoming events (`includePast=true` requires Admin) |
| `GET` | `/api/events/:id` | Public | Get single event details |
| `POST` | `/api/events` | Admin | Create an event |
| `PUT` | `/api/events/:id` | Admin | Update an event |
| `DELETE` | `/api/events/:id` | Admin | Soft-delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats to an event |
| `POST` | `/api/events/:id/book` | Protected | Atomically book N tickets |
| `GET` | `/api/bookings/me` | Protected | List caller's bookings |
| `POST` | `/api/bookings/:id/cancel` | Protected | Atomically cancel booking & restore seats |
| `GET` | `/api/admin/bookings` | Admin | List all customer bookings (paginated, status filter) |
| `GET` | `/api/admin/stats` | Admin | Get event, ticket, booking, and revenue statistics |
| `GET` | `/api/promotions` | Public | List active database-configured promotions |
| `POST` | `/api/newsletter/subscribe` | Public | Validate & persist newsletter email subscription |

Full request/response contracts are documented in [docs/api-documentation.md](docs/api-documentation.md).

---

## Running Tests & Coverage Report

### Backend

```bash
cd backend
npm run test:coverage
npm run lint
npm run typecheck
npm run build
```

**Observed Backend Test & Coverage Results** (`npm run test:coverage`):

- **Test Suites**: `14 passed, 14 total` (unit, integration, concurrency)
- **Tests**: `87 passed, 87 total`
- **Coverage**: `96.37%` statements · `88.14%` branches · `99.33%` functions · `97.23%` lines (exceeding the 90% line / 85% branch gates)
- **Concurrency Verification**:
  - 50 parallel 1-ticket booking requests against a 10-seat event → **10 succeeded (201), 40 rejected (409 `INSUFFICIENT_SEATS`), 0 seats remaining**.
  - 10 parallel cancellations of the same booking → **1 succeeded (200), 9 rejected (409 `ALREADY_CANCELLED`), seats restored once**.

### Frontend

```bash
cd frontend
npm test -- --run
npm run lint
npm run typecheck
npm run build
```

**Observed Frontend Test Results** (`npm test -- --run`):

- **Test Files**: `7 passed, 7 total` (`auth.test.tsx`, `events-and-bookings.test.tsx`, `admin.test.tsx`, `polish.test.tsx`, `stagepass-journeys.test.tsx`, `stagepass-master.test.tsx`, `qa-bugfixes.test.tsx`)
- **Tests**: `36 passed, 36 total`
- **Lint / Typecheck / Build**: `0` ESLint errors, `tsc --noEmit` & `vite build` pass.

---

## Screenshots

Manual UI screenshots can be placed in `docs/screenshots/` after starting the application locally (`http://localhost:5173`).

---

## Automated CI/CD Deployment

Automated `main`-branch deployment connects GitHub Actions, Netlify (`stagepass-tickets`), and AWS Lambda (`us-east-1`):

- Frontend CD ([.github/workflows/deploy-frontend.yml](.github/workflows/deploy-frontend.yml) & [netlify.toml](netlify.toml)): Runs lint, typecheck, Vitest, Vite production build, and backend `/api/health` compatibility check before deploying to Netlify.
- Backend CD ([.github/workflows/deploy-lambda.yml](.github/workflows/deploy-lambda.yml) & [backend/scripts/package-lambda.sh](backend/scripts/package-lambda.sh)): Runs backend lint, typecheck, PostgreSQL 16 test + coverage suite, builds RHEL-compatible Prisma + Express Lambda package, deploys via GitHub OIDC (`infra/aws/`), runs post-deploy health/API smoke checks, and supports automatic alias rollback on failure.
- Setup, required GitHub secrets/variables, and rollback runbook: [docs/ci-cd-deployment.md](docs/ci-cd-deployment.md).

---

## Known Limitations & Future Enhancements

- **Out of scope for v1** (per PRD Section 2.3 & 11.4): payment gateway integration, email/SMS notifications, visual seat maps, waitlists, per-user ticket caps, separate organiser accounts, refund processing, QR ticket PDFs, and i18n.
- **GitHub Actions CI**: `.github/workflows/ci.yml` has been authored and aligned with local test/build scripts, and has not yet been executed on a remote GitHub Actions runner until pushed to GitHub.

---

## Git Workflow

Commits follow Conventional Commits (`chore:`, `test:`, `feat:`, `refactor:`, `docs:`, `fix:`) with separate **RED** (failing test) → **GREEN** (minimal passing implementation) → **REFACTOR** commits for backend business logic and test-first Vitest suites on the frontend. AI tool usage and prompts are documented in the **My AI Usage** section below and under `prompts/`.

---

## My AI Usage

### AI Tools Used
- **Claude** — Requirements engineering & system architecture specification.
- **ChatGPT** — Prompt engineering, StagePass design guidance, and QA audit prompts.
- **Gemini** — Full-stack code implementation, TDD execution, test debugging, and Docker verification.

### How They Were Used
- **Claude (SRS & Technical Design):** Drafted and structured the primary specification (`Event Ticket Booking System – PRD, SRS, Technical Design & API Specification.md` / `.docx`), covering functional requirements, PostgreSQL schema constraints, atomic seat-reservation concurrency rules, API contracts, and traceability checklists.
- **ChatGPT (Application & QA Prompts):** Crafted and refined the iterative developer prompts used to drive StagePass UI/UX enhancements, 15-section homepage architecture, and QA bug remediation plans (exported in [prompts/app-prompts.md](prompts/app-prompts.md)).
- **Gemini (Coding, TDD & Debugging):**
  - Scaffolded the monorepo, Dockerfiles, GitHub Actions CI workflow, Prisma schema/migrations, Express modules, and React/Tailwind/TanStack Query UI.
  - Executed Red → Green → Refactor test cycles for auth, event CRUD, search filters, atomic booking, row-locked cancellation, and frontend Vitest/RTL/MSW suites.
  - Investigated and resolved runtime UI/integration issues, including navbar active indicators and live homepage filtration (full session log exported in [prompts/chat-history.md](prompts/chat-history.md) and [prompts/session-transcript.jsonl](prompts/session-transcript.jsonl)).

### Reflection on AI Impact
- **Positive Impact:** Combining Claude for rigorous upfront specs, ChatGPT for structured build/QA prompts, and Gemini for TDD-driven coding significantly compressed implementation time while maintaining strict contract alignment, modular layering, and high test coverage (`97.23%` backend line coverage, `88.14%` branch coverage).
- **Guardrails Needed:** AI outputs still required hands-on verification against real PostgreSQL and browser/DOM tests—relying on generated code without executing failing tests first would have left subtle integration bugs unnoticed.
- **Concrete Mistakes Caught & Fixed:**
  - **`setupEnv.ts` DB isolation**: `dotenv.config()` in `config.ts` initially loaded the development `DATABASE_URL` before test overrides; fixed by loading `dotenv.config()` first in `tests/setupEnv.ts` and forcing `DATABASE_URL` to `TEST_DATABASE_URL`.
  - **TypeScript parent `node_modules` resolution**: Confining `"typeRoots": ["./node_modules/@types"]` isolated typechecking from unrelated parent-folder `@types`.
  - **React modal `useFocusTrap` re-render bug**: Passing an inline `onEscape` callback in `useEffect` dependencies stole focus back to the close button while typing inside `EventFormModal` and `AddSeatsDialog`; fixed by storing `onEscape` in a ref.
  - **Search clear-filters debounce race**: Clearing the search input while a 300 ms debounced value was pending briefly re-wrote `?q=...` into the URL; fixed by guarding the effect with `debouncedSearch === searchInput`.
  - **Query-string-blind `NavLink` & unreactive homepage filters**: `<NavLink to="/events">` ignored `?category=` query strings and hid active indicators on `Concerts`/`Sports`/`Theatre`, while `HomePage` carousels ignored `CityContext` changes; caught via user QA and fixed under Red → Green TDD.
  - **Docker build context & `tsconfig.build.json`**: Added `.dockerignore` files and copied `tsconfig.build.json` plus `prisma` CLI into `backend/Dockerfile`.
- **Verification Performed**: Backend unit, integration, and real PostgreSQL concurrency tests (`14/14` suites, `87/87` tests), frontend Vitest/RTL/MSW tests (`7/7` files, `36/36` tests), TypeScript checks, ESLint checks, production builds, and live Docker Compose stack (`postgres`, `backend`, `frontend`) health/API smoke checks were executed and observed directly.

