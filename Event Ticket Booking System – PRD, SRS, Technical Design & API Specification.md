# Event Ticket Booking System – PRD, SRS, Technical Design & API Specification

*Incubyte TDD Kata · Version 1.0 · 11 December 2026*

---

## 1. Document Overview

### 1.1 Purpose

This document is the single source of truth for building the Event Ticket Booking System described in the Incubyte assessment. It combines:

- **PRD** – what we build and why (Section 2)
- **SRS** – testable functional and non‑functional requirements (Section 3)
- **Technical Design** – architecture, data model, concurrency, security (Sections 4–5)
- **API Specification** – every endpoint, payload, and error (Section 6)
- **Frontend Design** (Section 7), **Test Strategy / TDD plan** (Section 8), **Git & AI‑usage policy** (Section 9), **DevOps** (Section 10), **Delivery plan & README checklist** (Section 11), and a **Traceability Matrix** (Section 12).

### 1.2 Intended audience

The developer (you), reviewers at Incubyte, and anyone running the project locally.

### 1.3 Definitions

| Term | Meaning |
| --- | --- |
| Event | A scheduled happening users can buy tickets for |
| Seats available | Tickets still purchasable for an event |
| Booking | A user's purchase of N tickets for one event |
| Admin | User with role `ADMIN`; manages events and seats |
| User | User with role `USER`; browses, books, cancels |
| Upcoming | Event whose start date‑time is in the future |

### 1.3 Technology decisions (summary)

| Layer | Choice | Reason |
| --- | --- | --- |
| Backend | Node.js 20 + TypeScript + Express | Allowed by brief; strong typing; great test tooling |
| Database | PostgreSQL 16 | Real DB (in‑memory not allowed); row‑level locking and transactions |
| ORM / migrations | Prisma | Typed queries, migration history, easy test DB resets |
| Validation | Zod | Schema‑first, reusable on request bodies and queries |
| Auth | JWT (HS256) + bcrypt | Token‑based as required |
| Backend tests | Jest + Supertest | Unit + integration, coverage built in |
| Frontend | React 18 + Vite + TypeScript + Tailwind CSS 3 + HTML5/CSS3 | Required by brief |
| Frontend libs | React Router, TanStack Query, React Hook Form | Routing, server state, forms |
| Frontend tests | Vitest + React Testing Library + MSW | Component and flow tests with mocked API |
| DevOps | Docker Compose, GitHub Actions | One‑command setup, CI test report |

---

## 2. Product Requirements Document (PRD)

### 2.1 Vision

A clean, fast, trustworthy web app where people discover upcoming events, book tickets in seconds, and manage their bookings; and where admins can run an event catalogue without touching the database.

### 2.2 Problem statement

Ticket buying breaks down when (a) seats are oversold, (b) users cannot find relevant events quickly, or (c) bookings cannot be tracked or cancelled. The system must guarantee correct seat counts under concurrent use and give a clear, friendly experience.

### 2.3 Goals and non‑goals

**Goals**

1. Secure registration and login with JWT.
2. Admins create, edit, delete events and add seats.
3. Users search, filter, and book N tickets; cancel before the event starts.
4. Seat counts are always correct (no overselling, no lost seats on cancel).
5. Visually appealing, responsive SPA.
6. Demonstrable TDD, clean code, and transparent AI usage.

**Non‑goals (out of scope for v1)** Payment gateway integration, email/SMS notifications, seat maps / seat selection, refunds workflow, multi‑currency, social login, ticket QR codes, organiser accounts separate from admin. These are listed as future work in 11.4.

### 2.4 Personas

| Persona | Description | Key needs |
| --- | --- | --- |
| **Asha – Attendee (User)** | Wants to find a concert this month under a price limit | Fast search, clear availability, easy cancel |
| **Raj – Event Admin** | Manages the catalogue | Simple forms, validation errors that explain, add seats quickly |
| **Reviewer** | Incubyte engineer assessing the kata | Clean history, tests, README, AI transparency |

### 2.5 User stories and acceptance criteria

| ID | Story | Acceptance criteria |
| --- | --- | --- |
| US‑01 | As a visitor I can register | Valid name/email/password creates a `USER`; duplicate email rejected; password never returned |
| US‑02 | As a user I can log in | Valid credentials return a JWT and user profile; invalid return 401 with generic message |
| US‑03 | As a user I see upcoming events | Only future events shown, sorted by date ascending, paginated |
| US‑04 | As a user I can search and filter | Filter by text (name/venue), category, date range, price range; combinable |
| US‑05 | As a user I can book N tickets | N ≥ 1, integer, ≤ seats available; seats decrease by N; booking stored with total price |
| US‑06 | As a user I cannot book sold‑out or started events | API rejects; UI button disabled with reason |
| US‑07 | As a user I see my bookings | Newest first, with event info, tickets, total, status |
| US‑08 | As a user I can cancel my booking | Only owner, only before event starts, only once; seats returned |
| US‑09 | As an admin I can add an event | Unique event code; all fields validated |
| US‑10 | As an admin I can update an event | Code uniqueness preserved; seat totals cannot drop below tickets already sold |
| US‑11 | As an admin I can delete an event | Event disappears from listings; booking history preserved |
| US‑12 | As an admin I can add seats | Positive integer; available seats increase |
| US‑13 | As any user I get clear errors | Consistent error shape with a machine‑readable code and human message |

### 2.6 Success metrics

- 100 % of business rules covered by automated tests.
- ≥ 90 % line and ≥ 85 % branch coverage on backend services.
- Concurrency test: 50 parallel bookings for a 10‑seat event produce exactly 10 tickets sold.
- Lighthouse accessibility ≥ 90 on main pages; usable at 360 px width.
- Fresh clone to running app in under 5 minutes using the README.

### 2.7 Assumptions

1. Admin accounts are not self‑registered. They are created by a seed script using environment variables (or by promoting a user in the DB). Public registration always creates `USER`.
2. All times are stored in UTC and displayed in the browser's local time zone.
3. Prices are in a single currency (INR displayed as ₹, configurable).
4. A booking's total price is a snapshot (`price at booking × tickets`) and never changes if the event price is edited later.
5. "Delete event" is a soft delete so bookings keep a valid reference and history.
6. There is no per‑user ticket cap in v1 beyond seats available (configurable later).

### 2.8 Risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Race conditions oversell seats | High | Atomic conditional `UPDATE` inside a transaction; concurrency test |
| Double cancel returns seats twice | High | Row lock + status check in a transaction |
| Admin endpoints exposed to users | High | Role middleware + tests for 401/403 on every admin route |
| Weak TDD history | High (assessment) | Commit red/green/refactor separately; follow Section 9 |
| AI history edited or missing | Rejection | Export raw chats to `prompts/` unedited |
| Reused repo from earlier kata | Rejection | Fresh repo, first commit after assessment receipt |

---

## 3. Software Requirements Specification (SRS)

### 3.1 System context

Browser SPA (React) ⇄ REST API (Express) ⇄ PostgreSQL. No other external systems.

### 3.2 Actors and permissions

| Capability | Anonymous | USER | ADMIN |
| --- | --- | --- | --- |
| Register / login | ✔ | ✔ | ✔ |
| List / search / view events | ✖ | ✔ | ✔ |
| Book tickets | ✖ | ✔ | ✔ |
| View own bookings | ✖ | ✔ | ✔ |
| Cancel own booking | ✖ | ✔ | ✔ |
| Create / update / delete event | ✖ | ✖ | ✔ |
| Add seats | ✖ | ✖ | ✔ |

*Per the brief, the Events and Bookings groups are protected, so a valid token is required for all of them.*

### 3.3 Functional requirements

**Authentication**

- **FR‑A1** Register with `name`, `email`, `password`. Email is unique (case‑insensitive). Password ≥ 8 chars with a letter and a digit. Role is forced to `USER`.
- **FR‑A2** Login with email and password; return a signed JWT (expiry 1 h default) and the user profile.
- **FR‑A3** Protected routes require `Authorization: Bearer <token>`; missing, malformed, or expired tokens return 401.
- **FR‑A4** Admin routes require role `ADMIN`; otherwise 403.

**Events**

- **FR‑E1** Each event has: unique `id` (UUID), unique `eventCode`, `name`, `venue`, `category`, `eventDate` (date and time), `ticketPrice`, `seatsAvailable` (plus `totalSeats` internally exposed).
- **FR‑E2** Event code is unique across all events including soft‑deleted ones; duplicates on create or update are rejected with 409 `EVENT_CODE_EXISTS`.
- **FR‑E3** Categories are an enum: `concert`, `conference`, `sports`, `theatre` (extendable via a single constant/enum).
- **FR‑E4** Creating an event requires `eventDate` in the future, `ticketPrice ≥ 0`, `totalSeats ≥ 1`.
- **FR‑E5** `GET /api/events` returns only upcoming, non‑deleted events, ordered by date ascending, with pagination.
- **FR‑E6** `GET /api/events/search` supports combinable filters: `q` (name or venue, case‑insensitive contains), `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice`. Search also returns only upcoming events unless `includePast=true` is passed by an admin.
- **FR‑E7** Update event (admin) accepts partial changes. Changing `totalSeats` adjusts `seatsAvailable` by the same delta; the result must not be negative (`SEATS_BELOW_SOLD`, 409).
- **FR‑E8** Delete event (admin) soft‑deletes. Existing bookings remain viewable; new bookings and cancellations on a deleted event are blocked for new bookings, while confirmed bookings of a deleted event can still be cancelled (seats are irrelevant but status becomes cancelled). *(Simplification: cancellation of such bookings is allowed only if the event has not started.)*
- **FR‑E9** Add seats (admin): `seats` positive integer; increases both `totalSeats` and `seatsAvailable`.

**Bookings**

- **FR‑B1** `POST /api/events/:id/book` with `{ tickets }`. `tickets` must be an integer ≥ 1 (reject 0, negatives, decimals, strings, missing) with 400 `INVALID_TICKET_COUNT`.
- **FR‑B2** `tickets` must not exceed `seatsAvailable`; otherwise 409 `INSUFFICIENT_SEATS`, with seats unchanged.
- **FR‑B3** Events whose start date‑time has passed cannot be booked: 409 `EVENT_STARTED`.
- **FR‑B4** On success: decrement seats, create booking with `userId`, `eventId`, `tickets`, `unitPrice`, `totalPrice = unitPrice × tickets`, `bookedAt`, `status = CONFIRMED`. Seat decrement and booking insert are one atomic transaction.
- **FR‑B5** `GET /api/bookings/me` returns the caller's bookings only (newest first), including event summary.
- **FR‑B6** `POST /api/bookings/:id/cancel`: only the owner (else 403 `NOT_BOOKING_OWNER`); only while `now < eventDate` (else 409 `EVENT_STARTED`); only if `CONFIRMED` (else 409 `ALREADY_CANCELLED`). On success: set `CANCELLED`, record `cancelledAt`, add tickets back to `seatsAvailable` atomically.
- **FR‑B7** Seats available never exceed `totalSeats` and never go below zero (DB `CHECK` constraints).

**Frontend**

- **FR‑F1** Register and login forms with inline validation and error display.
- **FR‑F2** Home/dashboard lists upcoming events as cards with name, category badge, venue, date/time, price, seats left.
- **FR‑F3** Search bar plus filter panel (category, date range, price range) with URL‑synced query params and a clear‑filters action.
- **FR‑F4** Each card has a **Book** button opening a modal with a ticket‑count stepper (min 1, max seats left) and live total. Button is disabled for sold‑out or started events with a tooltip reason.
- **FR‑F5** **My Bookings** page lists bookings with status chips; **Cancel** shown only for confirmed bookings of events not yet started; confirmation dialog before cancelling.
- **FR‑F6** Admin area (visible only to admins): table of events, create/edit form, delete with confirm, add‑seats dialog.
- **FR‑F7** Auth state persisted; protected routes redirect to login; expired token logs out gracefully.

### 3.4 Business rules (authoritative list)

| ID | Rule | Error code | HTTP |
| --- | --- | --- | --- |
| BR‑1 | Event code unique | `EVENT_CODE_EXISTS` | 409 |
| BR‑2 | Tickets integer ≥ 1 | `INVALID_TICKET_COUNT` | 400 |
| BR‑3 | Tickets ≤ seats available | `INSUFFICIENT_SEATS` | 409 |
| BR‑4 | No booking after event start | `EVENT_STARTED` | 409 |
| BR‑5 | Booking snapshot of price, time, status | – | – |
| BR‑6 | Only owner can cancel | `NOT_BOOKING_OWNER` | 403 |
| BR‑7 | Cancel only before start | `EVENT_STARTED` | 409 |
| BR‑8 | Cancel returns seats; no double cancel | `ALREADY_CANCELLED` | 409 |

### 3.5 Non‑functional requirements

| ID | Category | Requirement |
| --- | --- | --- |
| NFR‑1 | Correctness | No overselling under concurrency (verified by test) |
| NFR‑2 | Security | bcrypt cost ≥ 10; JWT secret from env; Helmet; CORS allow‑list; rate limit on auth routes; parameterised queries via ORM; no sensitive data in logs or responses |
| NFR‑3 | Performance | P95 < 300 ms for list/search at 10 k events; indexes on search columns |
| NFR‑4 | Reliability | Health endpoint `GET /api/health`; graceful shutdown; migrations versioned |
| NFR‑5 | Usability | Responsive from 360 px; keyboard accessible; visible focus; WCAG AA contrast; loading, empty, and error states |
| NFR‑6 | Maintainability | Layered architecture, SOLID, ESLint + Prettier, TypeScript strict mode |
| NFR‑7 | Testability | Services depend on interfaces; clock is injectable; ≥ 90 % coverage |
| NFR‑8 | Observability | Structured request logs (pino) with request IDs |
| NFR‑9 | Portability | `docker compose up` brings up DB, API, and web |

### 3.6 Constraints

Real database required; React + Tailwind + HTML5/CSS3 required; JWT/token auth required; AI usage disclosed; fresh repo.

---

## 4. Technical Design

### 4.1 Architecture

```
┌────────────┐   HTTPS/JSON    ┌────────────────────────────────────────┐   SQL   ┌────────────┐
│ React SPA  │ ──────────────► │ Express API                            │ ──────► │ PostgreSQL │
│ (Vite)     │ ◄────────────── │ routes → controllers → services → repos│ ◄────── │            │
└────────────┘   Bearer JWT    └────────────────────────────────────────┘         └────────────┘
```

**Layers (backend)**

1. **Routes** – URL and middleware wiring only.
2. **Controllers** – parse request, call service, shape HTTP response. No business logic.
3. **Services** – business rules (`AuthService`, `EventService`, `BookingService`). Pure TypeScript, depend on repository interfaces and a `Clock`.
4. **Repositories** – data access (Prisma). Interfaces allow in‑memory fakes for fast unit tests.
5. **Middleware** – `authenticate`, `requireRole`, `validate(schema)`, `errorHandler`, `requestId`.
6. **Domain errors** – `AppError` subclasses mapped to HTTP codes in one place.

**SOLID mapping**

- **S**: each service owns one aggregate; validators separated from services.
- **O**: new categories or search filters are added without modifying core logic (filter builder composes predicates).
- **L**: any `EventRepository` implementation (Prisma or fake) is interchangeable.
- **I**: small repository interfaces (`BookingReader`, `BookingWriter` if needed).
- **D**: services receive dependencies via constructor injection from a composition root (`container.ts`).

### 4.2 Repository layout

```
event-ticket-booking/
├─ README.md              # overview, setup, screenshots, My AI Usage, test report
├─ prompts/               # raw, unedited AI chat exports
├─ docs/                  # this document, ER diagram, screenshots
├─ docker-compose.yml
├─ .github/workflows/ci.yml
├─ backend/
│  ├─ prisma/ (schema.prisma, migrations/, seed.ts)
│  ├─ src/
│  │  ├─ app.ts, server.ts, container.ts, config.ts
│  │  ├─ domain/ (errors.ts, types.ts, clock.ts)
│  │  ├─ middleware/
│  │  ├─ modules/
│  │  │  ├─ auth/    (routes, controller, service, schema)
│  │  │  ├─ events/  (routes, controller, service, repository, schema)
│  │  │  └─ bookings/(routes, controller, service, repository, schema)
│  │  └─ utils/
│  └─ tests/ (unit/, integration/, concurrency/)
└─ frontend/
   └─ src/ (api/, components/, features/, pages/, hooks/, routes/, test/)
```

### 4.3 Data model

**users**

| Column | Type | Notes |
| --- | --- | --- |
| id | UUID PK |  |
| name | VARCHAR(100) |  |
| email | VARCHAR(255) | unique, stored lowercase |
| password\_hash | VARCHAR(255) | bcrypt |
| role | ENUM(`USER`,`ADMIN`) | default `USER` |
| created\_at | TIMESTAMPTZ |  |

**events**

| Column | Type | Notes |
| --- | --- | --- |
| id | UUID PK |  |
| event\_code | VARCHAR(30) | **unique** (includes soft‑deleted) |
| name | VARCHAR(150) |  |
| venue | VARCHAR(150) |  |
| category | ENUM | concert, conference, sports, theatre |
| event\_date | TIMESTAMPTZ | start date‑time |
| price\_cents | INTEGER | `CHECK (price_cents >= 0)`; API exposes decimal `ticketPrice` |
| total\_seats | INTEGER | `CHECK (total_seats >= 0)` |
| seats\_available | INTEGER | `CHECK (seats_available >= 0 AND seats_available <= total_seats)` |
| deleted\_at | TIMESTAMPTZ NULL | soft delete |
| created\_by | UUID FK users |  |
| created\_at, updated\_at | TIMESTAMPTZ |  |

Indexes: `UNIQUE(event_code)`, `(event_date)`, `(category)`, `(price_cents)`, trigram or lower‑case index on `name` and `venue` for search.

**bookings**

| Column | Type | Notes |
| --- | --- | --- |
| id | UUID PK |  |
| user\_id | UUID FK users | indexed |
| event\_id | UUID FK events | indexed |
| tickets | INTEGER | `CHECK (tickets >= 1)` |
| unit\_price\_cents | INTEGER | snapshot at booking time |
| total\_price\_cents | INTEGER | `unit_price_cents × tickets` |
| status | ENUM(`CONFIRMED`,`CANCELLED`) |  |
| booked\_at | TIMESTAMPTZ |  |
| cancelled\_at | TIMESTAMPTZ NULL |  |

```
users 1 ──── * bookings * ──── 1 events
```

### 4.4 Concurrency and atomicity (critical)

**Booking** (single transaction):

1. Validate `tickets` is an integer ≥ 1 (before touching the DB).
2. Atomic claim:

   ```sql
   UPDATE events
   SET seats_available = seats_available - :n, updated_at = now()
   WHERE id = :id AND deleted_at IS NULL
     AND event_date > :now AND seats_available >= :n
   RETURNING price_cents;
   ```
3. If 0 rows updated, re‑read the event to choose the precise error: not found → 404; started → `EVENT_STARTED`; else `INSUFFICIENT_SEATS`. Seats remain unchanged.
4. Insert booking with `unit_price_cents = RETURNING price_cents`.
5. Commit. Any failure rolls back both steps.

**Cancellation** (single transaction):

1. `SELECT ... FROM bookings WHERE id = :id FOR UPDATE`.
2. Check owner, then status, then `now < event_date`.
3. Update booking to `CANCELLED` with `cancelled_at`.
4. `UPDATE events SET seats_available = seats_available + :tickets WHERE id = :eventId`.
5. Commit.

Because the conditional `UPDATE` is atomic, the database decides the winner among simultaneous requests; no application‑level locks are needed.

### 4.5 Authentication and authorisation

- Passwords hashed with bcrypt (cost 10–12).
- JWT payload: `{ sub: userId, role, iat, exp }`; signed with `JWT_SECRET`; expiry `JWT_EXPIRES_IN` (default `1h`).
- `authenticate` verifies the token and attaches `req.user`. `requireRole('ADMIN')` guards admin routes.
- Role comes from the token but is re‑checked from the DB for admin writes (optional hardening) so demoted admins lose access quickly.
- Login errors are generic (`INVALID_CREDENTIALS`) to avoid user enumeration.
- Rate limit: 10 attempts per minute per IP on `/api/auth/*`.

### 4.6 Validation

Zod schemas per route (body, params, query). Failures produce 400 `VALIDATION_ERROR` with a `details` array of `{ field, message }`. UUID params are validated before hitting the DB.

### 4.7 Error model

One error shape everywhere:

```json
{
  "error": {
    "code": "INSUFFICIENT_SEATS",
    "message": "Only 3 seats are available for this event.",
    "details": []
  }
}
```

| HTTP | Used for |
| --- | --- |
| 400 | Validation errors, invalid ticket count |
| 401 | Missing/invalid/expired token, bad credentials |
| 403 | Wrong role or not booking owner |
| 404 | Event/booking not found |
| 409 | Business conflicts (duplicate code/email, no seats, started, already cancelled) |
| 429 | Rate limited |
| 500 | Unexpected error (message hidden, logged with request ID) |

### 4.8 Time handling

A `Clock` interface (`now(): Date`) is injected into services so tests can freeze time and cover "event already started" and "cancel just before start" without sleeping.

### 4.9 Configuration (`.env.example`)

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ticketing
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ticketing_test
JWT_SECRET=change-me-long-random-string
JWT_EXPIRES_IN=1h
BCRYPT_COST=10
CORS_ORIGIN=http://localhost:5173
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChangeMe123
PORT=4000
```

---

## 5. Search Design

`GET /api/events/search` builds a `WHERE` clause from whichever filters are present (all optional, combined with AND):

| Param | Behaviour |
| --- | --- |
| `q` | `name ILIKE %q% OR venue ILIKE %q%` |
| `name`, `venue` | individual case‑insensitive contains |
| `category` | exact enum match |
| `dateFrom`, `dateTo` | `event_date >= dateFrom` and `<= end of dateTo day` (ISO 8601); `dateFrom ≤ dateTo` required |
| `minPrice`, `maxPrice` | decimal; `minPrice ≤ maxPrice` required |
| `page`, `limit` | defaults 1 and 12; max limit 50 |
| `sort` | `date` (default), `price`, `-price`, `-date` |

Always restricts to `deleted_at IS NULL` and `event_date > now` (upcoming).

---

## 6. API Specification

**Base URL:** `/api` · **Format:** JSON · **Auth:** `Authorization: Bearer <JWT>` unless marked *Public*.

### 6.1 Auth

#### POST /api/auth/register  *(Public)*

Request:

```json
{ "name": "Asha Rao", "email": "asha@example.com", "password": "Passw0rdX" }
```

**201**

```json
{ "user": { "id": "uuid", "name": "Asha Rao", "email": "asha@example.com", "role": "USER" } }
```

Errors: 400 `VALIDATION_ERROR`, 409 `EMAIL_EXISTS`.

#### POST /api/auth/login  *(Public)*

Request: `{ "email": "asha@example.com", "password": "Passw0rdX" }` **200**

```json
{ "token": "eyJhbGciOi...", "expiresIn": 3600,
  "user": { "id": "uuid", "name": "Asha Rao", "email": "asha@example.com", "role": "USER" } }
```

Errors: 400 `VALIDATION_ERROR`, 401 `INVALID_CREDENTIALS`, 429.

### 6.2 Events (all protected)

**Event object**

```json
{
  "id": "uuid",
  "eventCode": "CON-2027-001",
  "name": "Indie Rock Night",
  "venue": "Jawaharlal Nehru Stadium, Delhi",
  "category": "concert",
  "eventDate": "2027-02-14T13:30:00.000Z",
  "ticketPrice": 1499.00,
  "totalSeats": 200,
  "seatsAvailable": 137
}
```

#### GET /api/events

Query: `page`, `limit`, `sort`. **200**

```json
{ "data": [ /* Event */ ], "page": 1, "limit": 12, "total": 34, "totalPages": 3 }
```

Errors: 401.

#### GET /api/events/search

Query params per Section 5. Example: `/api/events/search?q=rock&category=concert&minPrice=500&maxPrice=2000&dateFrom=2027-02-01&dateTo=2027-02-28` **200** same shape as list. Errors: 400 `VALIDATION_ERROR` (e.g., bad range), 401.

#### GET /api/events/:id

Return a single event (useful for the booking modal). **200** Event · Errors: 401, 404 `EVENT_NOT_FOUND`.

#### POST /api/events  *(Admin)*

```json
{ "eventCode": "CON-2027-001", "name": "Indie Rock Night", "venue": "JLN Stadium",
  "category": "concert", "eventDate": "2027-02-14T13:30:00Z",
  "ticketPrice": 1499, "totalSeats": 200 }
```

**201** Event (with `seatsAvailable = totalSeats`). Errors: 400 (past date, negative price, bad category), 401, 403, 409 `EVENT_CODE_EXISTS`.

#### PUT /api/events/:id  *(Admin)*

Partial update of any of: `eventCode`, `name`, `venue`, `category`, `eventDate`, `ticketPrice`, `totalSeats`. **200** Event. Errors: 400, 401, 403, 404, 409 `EVENT_CODE_EXISTS`, 409 `SEATS_BELOW_SOLD`.

#### DELETE /api/events/:id  *(Admin)*

**204** no body (soft delete). Errors: 401, 403, 404.

#### POST /api/events/:id/add-seats  *(Admin)*

Request: `{ "seats": 50 }` → **200** updated Event. Errors: 400 `INVALID_SEAT_COUNT` (not an integer ≥ 1), 401, 403, 404.

### 6.3 Bookings (all protected)

**Booking object**

```json
{
  "id": "uuid",
  "eventId": "uuid",
  "event": { "name": "Indie Rock Night", "venue": "JLN Stadium", "eventDate": "2027-02-14T13:30:00.000Z", "eventCode": "CON-2027-001" },
  "tickets": 2,
  "unitPrice": 1499.00,
  "totalPrice": 2998.00,
  "bookedAt": "2026-12-11T09:00:00.000Z",
  "status": "confirmed",
  "cancelledAt": null,
  "canCancel": true
}
```

#### POST /api/events/:id/book

Request: `{ "tickets": 2 }` → **201** Booking. Errors: 400 `INVALID_TICKET_COUNT`, 401, 404 `EVENT_NOT_FOUND`, 409 `INSUFFICIENT_SEATS`, 409 `EVENT_STARTED`.

#### GET /api/bookings/me

Query: `status` (optional: `confirmed` | `cancelled`), `page`, `limit`. **200**

```json
{ "data": [ /* Booking */ ], "page": 1, "limit": 12, "total": 5, "totalPages": 1 }
```

#### POST /api/bookings/:id/cancel

No body. **200** Booking with `status: "cancelled"` and `cancelledAt` set. Errors: 401, 403 `NOT_BOOKING_OWNER`, 404 `BOOKING_NOT_FOUND`, 409 `EVENT_STARTED`, 409 `ALREADY_CANCELLED`.

*Note on ownership vs. existence:* the owner check runs after the lookup; a non‑owner receives 403 (the brief says only the booker may cancel).

### 6.4 Health

`GET /api/health` *(Public)* → `200 { "status": "ok" }`

### 6.5 Route ordering note

Register `GET /api/events/search` **before** `GET /api/events/:id` so "search" is not parsed as an id.

### 6.6 Error code catalogue

`VALIDATION_ERROR`, `EMAIL_EXISTS`, `INVALID_CREDENTIALS`, `UNAUTHENTICATED`, `FORBIDDEN`, `EVENT_NOT_FOUND`, `BOOKING_NOT_FOUND`, `EVENT_CODE_EXISTS`, `INVALID_TICKET_COUNT`, `INVALID_SEAT_COUNT`, `INSUFFICIENT_SEATS`, `EVENT_STARTED`, `NOT_BOOKING_OWNER`, `ALREADY_CANCELLED`, `SEATS_BELOW_SOLD`, `RATE_LIMITED`, `INTERNAL_ERROR`.

---

## 7. Frontend Design

### 7.1 Pages and routes

| Route | Access | Content |
| --- | --- | --- |
| `/login`, `/register` | Public | Forms with inline validation |
| `/` | User/Admin | Hero, search bar, filter panel, event grid, pagination |
| `/my-bookings` | User/Admin | Booking list, status chips, cancel action |
| `/admin/events` | Admin | Events table, create/edit drawer, delete confirm, add seats dialog |
| `*` | – | Friendly 404 |

### 7.2 Key components

`NavBar`, `EventCard`, `EventGrid`, `FilterPanel`, `SearchInput` (debounced 300 ms), `BookingModal` (stepper + live total), `BookingCard`, `ConfirmDialog`, `EventForm`, `AddSeatsDialog`, `Toast`, `Skeleton`, `EmptyState`, `ProtectedRoute`, `AdminRoute`.

### 7.3 State and data flow

- **Auth context**: token + user in memory and `localStorage`; Axios/fetch wrapper adds the header and logs out on 401.
- **TanStack Query** for server state. Query keys: `['events', filters]`, `['bookings','me']`. After booking or cancelling, invalidate both so seat counts refresh.
- Filters live in the URL query string so views are shareable and back/forward work.
- Error handling maps API `error.code` to friendly messages (e.g., `INSUFFICIENT_SEATS` → "Someone just booked the last seats. Try fewer tickets.").

### 7.4 Button rules (acceptance‑critical)

- **Book** is disabled when `seatsAvailable === 0` (label "Sold out") or `eventDate <= now` (label "Started").
- **Cancel** is shown only when `status === 'confirmed'` and `eventDate > now` (use the API's `canCancel` as the source of truth).

### 7.5 Visual design

- Tailwind with a custom theme: deep indigo primary, warm accent, neutral slate surfaces; dark mode via `class` strategy.
- Category badges with distinct colours and icons (concert, conference, sports, theatre).
- Card grid: 1 column (mobile), 2 (tablet), 3–4 (desktop). Subtle hover lift, skeleton loaders, smooth modal transitions.
- Seat urgency cue: amber "Only 5 left" when ≤ 10 seats; red "Sold out".
- Accessibility: semantic HTML5 landmarks, labelled inputs, focus trap in modals, `aria-live` for toasts, colour contrast AA.

### 7.6 Frontend testing

Vitest + RTL with MSW: login flow; filter updates query; booking modal respects min/max; disabled states for sold‑out/started events; cancel button visibility; admin routes hidden for users.

---

## 8. Test Strategy and TDD Plan

### 8.1 Approach

**Red → Green → Refactor** for every behaviour. Write one failing test, make it pass with the simplest code, then refactor with tests green. Commit at each step (see Section 9).

### 8.2 Test pyramid

| Level | Tooling | Scope | Share |
| --- | --- | --- | --- |
| Unit | Jest + fakes | Services, validators, filter builder, clock logic | \~60 % |
| Integration | Jest + Supertest + real test Postgres | Routes, auth, DB constraints, transactions | \~30 % |
| Concurrency | Jest + `Promise.all` | Overselling, double cancel | few, critical |
| Frontend | Vitest + RTL + MSW | Components and flows | \~ |
| E2E (optional) | Playwright | Register → book → cancel | 1–2 |

### 8.3 Backend test cases (each is a red→green cycle)

**Auth**

1. Register stores hashed password and returns no hash.
2. Register with duplicate email (different case) → 409.
3. Register rejects weak password / invalid email.
4. Cannot register as admin by sending `role`.
5. Login success returns token that decodes to correct `sub` and `role`.
6. Wrong password and unknown email return the same 401.
7. Protected route without/invalid/expired token → 401.

**Events** 8. Admin creates event; user gets 403; anonymous gets 401. 9. Duplicate `eventCode` on create → 409 `EVENT_CODE_EXISTS`. 10. Update to another event's code → 409; update to own code succeeds. 11. Create with past date / negative price / invalid category → 400. 12. List excludes past and deleted events; sorted by date. 13. Search: each filter alone, combined filters, inverted ranges → 400, case‑insensitivity. 14. `totalSeats` update adjusts availability; lowering below sold → 409. 15. Delete soft‑deletes; deleted event not listed and not bookable; bookings still readable. 16. Add seats: valid increases both counters; 0, −5, 2.5, "10" → 400.

**Booking** 17. Book 2 tickets: seats −2, booking stored with total = price × 2, status confirmed, `bookedAt` set. 18. Reject tickets 0, −1, 1.5, "2", null, missing → 400, seats unchanged. 19. Reject tickets > seats available → 409, seats unchanged. 20. Book exactly the remaining seats → seats = 0; next booking → 409. 21. Event already started (frozen clock) → 409. 22. Total uses price at booking time even after price update. 23. `GET /bookings/me` returns only caller's bookings.

**Cancellation** 24. Owner cancels before start → cancelled, seats restored. 25. Another user cancels → 403, nothing changes. 26. Cancel after start → 409. 27. Cancel twice → second is 409 and seats are restored only once. 28. Unknown booking id → 404; malformed id → 400.

**Concurrency** 29. 50 parallel bookings × 1 ticket for 10 seats → exactly 10 succeed, seats = 0. 30. 10 parallel cancels of the same booking → exactly 1 succeeds; seats restored once.

### 8.4 Test data and isolation

Dedicated `ticketing_test` DB; migrations applied once; tables truncated between tests; builders/factories (`buildEvent()`, `buildUser()`); frozen `FakeClock`.

### 8.5 Coverage and reporting

Jest `--coverage` thresholds: lines 90, branches 85. Output an HTML report plus JUnit XML. Save a text summary and screenshot of results into the README's "Test Report" section; CI uploads the report as an artifact.

---

## 9. Git Workflow and AI Usage Policy

### 9.1 Repository rules

- **Fresh repository**; the first commit must be dated after receiving the assessment. Do not reuse code from any earlier Incubyte kata.
- Branch: `main` plus short‑lived feature branches (optional); linear history preferred.
- Conventional commits: `test:`, `feat:`, `refactor:`, `fix:`, `docs:`, `chore:`.

### 9.2 Red‑Green‑Refactor commit pattern

```
test: add failing test for rejecting zero tickets      (RED)
feat: validate ticket count in BookingService          (GREEN)
refactor: extract ticket validation into value object   (REFACTOR)
```

Never commit tests and implementation together for backend logic. Keep each commit small and runnable.

### 9.3 AI co‑authorship

For every commit where AI helped, add a blank line and the trailer at the end of the message:

```
feat: implement user registration endpoint

Used an AI assistant to generate the initial controller boilerplate,
then added validation and duplicate‑email handling manually.

Co-authored-by: AI Tool Name <AI@users.noreply.github.com>
```

### 9.4 README "My AI Usage" section (mandatory)

Must cover: (1) tools used, (2) how each was used (e.g., brainstorming endpoint structure, generating test skeletons, debugging a Prisma transaction), (3) honest reflection on impact: time saved, mistakes the AI made and you fixed, what you verified by hand. Be ready to discuss this in the interview.

### 9.5 `prompts/` folder (strict)

- Include **every** AI session used for this assessment, exactly as exported (`.md`, `.json`, `.jsonl`, `.txt`) or as public share links.
- **Do not summarise, edit, or convert** them. You may redact credentials, personal info, and local file paths only.
- If a tool cannot export, paste the complete conversation into a file and name the tool.

### 9.6 Submission

Either a public GitHub URL or a bundle: commit everything, then

```
git bundle create <your-full-name>.bundle --all
git bundle verify <your-full-name>.bundle
```

and upload the `.bundle` file.

---

## 10. DevOps

### 10.1 Local setup (to be placed in README)

```
# 1. Database
docker compose up -d db

# 2. Backend
cd backend && cp .env.example .env
npm install
npx prisma migrate dev
npm run seed          # creates admin + sample events
npm run dev           # http://localhost:4000

# 3. Frontend
cd ../frontend && cp .env.example .env   # VITE_API_URL=http://localhost:4000/api
npm install
npm run dev           # http://localhost:5173

# Tests
cd backend && npm test -- --coverage
cd frontend && npm test
```

### 10.2 CI (GitHub Actions)

On push/PR: start Postgres service → install → lint → type‑check → backend tests with coverage → frontend tests → build both → upload coverage artifacts.

### 10.3 Deployment (optional brownie points)

Frontend on Vercel or Netlify; backend on Render, Railway, or Heroku; managed PostgreSQL (Neon, Supabase, Railway). Set `CORS_ORIGIN`, `JWT_SECRET`, `DATABASE_URL` as platform secrets and run `prisma migrate deploy` on release.

---

## 11. Delivery Plan

### 11.1 Milestones

| # | Milestone | Outputs |
| --- | --- | --- |
| M0 | Repo, tooling, CI, Docker, empty health test | First commit, lint/test pipeline |
| M1 | Auth (TDD) | Register, login, JWT middleware, role guard |
| M2 | Events CRUD + unique code (TDD) | Admin endpoints, soft delete |
| M3 | Listing and search (TDD) | Filters, pagination, sorting, indexes |
| M4 | Booking + add seats (TDD) | Atomic booking, rules BR‑2..BR‑5 |
| M5 | Cancellation + concurrency tests | BR‑6..BR‑8, parallel tests |
| M6 | Frontend foundation | Routing, auth, API client, layout |
| M7 | Frontend features | Events, filters, booking modal, my bookings |
| M8 | Admin UI | Event CRUD forms, add seats |
| M9 | Polish | Responsive, dark mode, a11y, empty/loading states |
| M10 | Docs and submission | README, screenshots, test report, prompts folder, optional deploy |

### 11.2 Definition of Done (per feature)

Tests written first and passing · coverage thresholds met · lint and types clean · error cases covered · commit history shows red/green/refactor · AI co‑author trailers added · docs updated.

### 11.3 README checklist

- [ ] Project explanation and feature list
- [ ] Setup for backend and frontend, env vars, seeding admin
- [ ] Screenshots (login, home with filters, booking modal, my bookings, admin)
- [ ] Test report (command, summary table, coverage screenshot)
- [ ] **My AI Usage** section
- [ ] `prompts/` folder committed, unedited
- [ ] Live link (optional)
- [ ] Architecture diagram and link to this document

### 11.4 Future enhancements

Payment integration, email confirmations, seat maps, waitlists, per‑user ticket limits, organiser role, refunds, QR tickets, analytics dashboard, i18n.

---

## 12. Traceability Matrix

| Brief requirement | PRD story | SRS requirement | API | Test cases |
| --- | --- | --- | --- | --- |
| Register / login, JWT | US‑01, US‑02 | FR‑A1–A4 | `/auth/register`, `/auth/login` | 1–7 |
| Add event (admin) | US‑09 | FR‑E1–E4, BR‑1 | `POST /events` | 8–11 |
| View upcoming events | US‑03 | FR‑E5 | `GET /events` | 12 |
| Search events | US‑04 | FR‑E6 | `GET /events/search` | 13 |
| Update / delete (admin) | US‑10, US‑11 | FR‑E7, FR‑E8 | `PUT`, `DELETE /events/:id` | 10, 14, 15 |
| Book tickets | US‑05, US‑06 | FR‑B1–B4, BR‑2..5 | `POST /events/:id/book` | 17–23, 29 |
| Add seats (admin) | US‑12 | FR‑E9 | `POST /events/:id/add-seats` | 16 |
| My bookings | US‑07 | FR‑B5 | `GET /bookings/me` | 23 |
| Cancel booking | US‑08 | FR‑B6, BR‑6..8 | `POST /bookings/:id/cancel` | 24–28, 30 |
| SPA with Tailwind/React | – | FR‑F1–F7 | – | Frontend tests |
| TDD, clean code, Git | – | NFR‑6, NFR‑7 | – | Commit history |
| AI policy | – | Section 9 | – | README, `prompts/` |

---

## Appendix A – Seed Data (suggested)

| Code | Name | Category | Venue | Price | Seats |
| --- | --- | --- | --- | --- | --- |
| CON‑001 | Indie Rock Night | concert | JLN Stadium, Delhi | ₹1,499 | 200 |
| CNF‑001 | DevSummit 2027 | conference | Bharat Mandapam, Delhi | ₹4,999 | 500 |
| SPT‑001 | Premier Cricket Derby | sports | Eden Gardens, Kolkata | ₹2,500 | 1000 |
| THR‑001 | The Last Act | theatre | Prithvi Theatre, Mumbai | ₹800 | 120 |
| CON‑002 | Sufi Evening | concert | Kamani Auditorium, Delhi | ₹999 | 10 |

Include one event already sold out and one that starts within minutes (dev only) to demo disabled button states.

## Appendix B – Sample Prisma Schema (abridged)

```prisma
enum Role { USER ADMIN }
enum Category { concert conference sports theatre }
enum BookingStatus { CONFIRMED CANCELLED }

model User {
  id           String    @id @default(uuid())
  name         String
  email        String    @unique
  passwordHash String
  role         Role      @default(USER)
  bookings     Booking[]
  createdAt    DateTime  @default(now())
}

model Event {
  id             String    @id @default(uuid())
  eventCode      String    @unique
  name           String
  venue          String
  category       Category
  eventDate      DateTime
  priceCents     Int
  totalSeats     Int
  seatsAvailable Int
  deletedAt      DateTime?
  bookings       Booking[]
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt
  @@index([eventDate])
  @@index([category])
}

model Booking {
  id              String        @id @default(uuid())
  userId          String
  eventId         String
  tickets         Int
  unitPriceCents  Int
  totalPriceCents Int
  status          BookingStatus @default(CONFIRMED)
  bookedAt        DateTime      @default(now())
  cancelledAt     DateTime?
  user            User          @relation(fields: [userId], references: [id])
  event           Event         @relation(fields: [eventId], references: [id])
  @@index([userId])
  @@index([eventId])
}
```

Add the `CHECK` constraints (`seats_available >= 0`, `seats_available <= total_seats`, `tickets >= 1`) in a raw SQL migration, since Prisma does not model them directly.
