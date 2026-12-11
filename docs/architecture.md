# System Architecture

## 1. High-Level Overview

The Event Ticket Booking System (`StagePass`) follows a three-tier client–server architecture:

```
┌───────────────────────────┐    HTTPS / JSON     ┌───────────────────────────────────────────┐    SQL (Prisma)    ┌──────────────────┐
│  React 18 + Vite SPA      │ ──────────────────► │  Express + TypeScript REST API            │ ─────────────────► │  PostgreSQL 16   │
│  (Tailwind CSS, Router,   │ ◄────────────────── │  Routes → Controllers → Services → Repos  │ ◄───────────────── │  Row Locks +     │
│   TanStack Query, Zod)    │     Bearer JWT      │  Auth / Rate Limit / Helmet / Pino        │                    │  CHECK Rules     │
└───────────────────────────┘                     └───────────────────────────────────────────┘                    └──────────────────┘
```

## 2. Backend Layered Design

1. **Routes** (`src/modules/*/*.routes.ts`): Wire HTTP verbs, URL paths, authentication (`authenticate`), role guards (`requireRole('ADMIN')`), and Zod request validation (`validate`). Contain zero business logic.
2. **Controllers** (`src/modules/*/*.controller.ts`): Extract validated request fields, invoke services, and serialize HTTP responses. Forward all errors via `next(err)`.
3. **Services** (`src/modules/*/*.service.ts`): Pure domain/application logic (`AuthService`, `EventService`, `BookingService`). Depend only on repository interfaces and an injectable `Clock` (`now(): Date`), enabling fast, deterministic unit tests.
4. **Repositories** (`src/modules/*/*.repository.ts`): PostgreSQL persistence via Prisma ORM and parameterized `$queryRaw` / `$executeRaw` for atomic conditional seat updates and `SELECT ... FOR UPDATE` row locks.
5. **Domain & Middleware** (`src/domain/`, `src/middleware/`):
   - `AppError` hierarchy (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`) mapped centrally in `errorHandler.ts` to `{ error: { code, message, details } }`.
   - `requestIdMiddleware` attaches `X-Request-Id` to every request/response and structured Pino logs.
   - `express-rate-limit` limits `/api/auth/*` to 10 requests per minute per IP.

## 3. Concurrency & Atomicity Strategy

- **Booking (`POST /api/events/:id/book`)**: Inside a single PostgreSQL transaction, an atomic conditional `UPDATE events SET seats_available = seats_available - :n WHERE id = :id AND deleted_at IS NULL AND event_date > :now AND seats_available >= :n RETURNING price_cents` ensures PostgreSQL serializes concurrent seat claims without overselling. If zero rows match, the service inspects the row to distinguish `404 EVENT_NOT_FOUND`, `409 EVENT_STARTED`, and `409 INSUFFICIENT_SEATS`.
- **Cancellation (`POST /api/bookings/:id/cancel`)**: Inside a transaction, `SELECT ... FROM bookings WHERE id = :id FOR UPDATE` locks the booking row, validates ownership (`403 NOT_BOOKING_OWNER`), status (`409 ALREADY_CANCELLED`), and event start time (`409 EVENT_STARTED`), marks the booking `CANCELLED`, and atomically restores `seats_available` on `events`.
- **Seat Capacity Updates (`PUT /api/events/:id`)**: Locks the event row with `FOR UPDATE` before recalculating `seats_available = newTotalSeats - soldSeats`, rejecting reductions below sold tickets with `409 SEATS_BELOW_SOLD`.

## 4. Frontend Architecture

- **State Management**:
  - `AuthContext` stores the JWT and user profile in memory and `localStorage`, injects `Authorization: Bearer <token>` via Axios interceptors, and automatically logs out on `401`.
  - `TanStack Query` manages server cache (`['events', params]`, `['bookings', 'me', params]`) and invalidates queries after bookings, cancellations, and admin mutations.
  - `URLSearchParams` keeps search text (debounced 300 ms), category, date range, price range, sort, and page synchronized with the browser URL.
- **Accessibility & UX**: Semantic landmarks, skip-to-content link, modal focus trapping (`useFocusTrap`) with Escape dismissal, `aria-live` toasts, light/dark mode (`class` strategy), and responsive Tailwind layouts from 360 px upward.
