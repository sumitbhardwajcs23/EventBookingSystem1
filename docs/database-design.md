# Database Design

## 1. Entity-Relationship Overview

```
users (1) ────────< (N) bookings (N) >──────── (1) events
  │                                                  ▲
  └─────────────────── created_by ───────────────────┘
```

## 2. Tables & Constraints

### `users`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PRIMARY KEY` | Generated UUID v4 |
| `name` | `VARCHAR(100)` | `NOT NULL` | Display name |
| `email` | `VARCHAR(255)` | `UNIQUE, NOT NULL` | Always stored lowercase |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | bcrypt hash (cost 10–12) |
| `role` | `Role` enum | `NOT NULL, DEFAULT 'USER'` | `USER` or `ADMIN` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Account creation timestamp |

### `events`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PRIMARY KEY` | Generated UUID v4 |
| `event_code` | `VARCHAR(30)` | `UNIQUE, NOT NULL` | Unique across active & soft-deleted events |
| `name` | `VARCHAR(150)` | `NOT NULL` | Event title |
| `venue` | `VARCHAR(150)` | `NOT NULL` | Event venue |
| `category` | `Category` enum | `NOT NULL` | `concert`, `conference`, `sports`, `theatre` |
| `event_date` | `TIMESTAMPTZ` | `NOT NULL` | Start timestamp (UTC) |
| `price_cents` | `INTEGER` | `NOT NULL, CHECK (price_cents >= 0)` | Stored in minor units |
| `total_seats` | `INTEGER` | `NOT NULL, CHECK (total_seats >= 0)` | Capacity |
| `seats_available` | `INTEGER` | `NOT NULL, CHECK (seats_available >= 0 AND seats_available <= total_seats)` | Remaining purchasable seats |
| `deleted_at` | `TIMESTAMPTZ` | `NULL` | Soft-delete timestamp |
| `created_by` | `UUID` | `NOT NULL, FK → users(id)` | Creating admin |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | Last update timestamp |

**Indexes on `events`:**
- `UNIQUE (event_code)`
- `BTREE (event_date)`, `BTREE (category)`, `BTREE (price_cents)`
- Partial index `BTREE (event_date) WHERE deleted_at IS NULL`
- GIN trigram indexes (`pg_trgm`) on `name` and `venue` for fast case-insensitive `ILIKE` search.

### `bookings`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PRIMARY KEY` | Generated UUID v4 |
| `user_id` | `UUID` | `NOT NULL, FK → users(id)` | Booking owner |
| `event_id` | `UUID` | `NOT NULL, FK → events(id)` | Booked event |
| `tickets` | `INTEGER` | `NOT NULL, CHECK (tickets >= 1)` | Number of tickets |
| `unit_price_cents` | `INTEGER` | `NOT NULL, CHECK (unit_price_cents >= 0)` | Price snapshot at booking |
| `total_price_cents` | `INTEGER` | `NOT NULL, CHECK (total_price_cents >= 0)` | `unit_price_cents * tickets` |
| `status` | `BookingStatus` enum | `NOT NULL, DEFAULT 'CONFIRMED'` | `CONFIRMED` or `CANCELLED` |
| `booked_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Booking timestamp |
| `cancelled_at` | `TIMESTAMPTZ` | `NULL` | Cancellation timestamp |

**Indexes on `bookings`:**
- `BTREE (user_id)`, `BTREE (event_id)`, `BTREE (user_id, booked_at)`

## 3. Migration History

1. `20261211165019_init_users` — `Role` enum and `users` table
2. `20261211165810_add_events` — `Category` enum, `events` table, and `CHECK` constraints
3. `20261211170600_add_event_search_indexes` — `pg_trgm` extension, GIN trigram indexes on `name`/`venue`, and partial active-date index
4. `20261211170912_add_bookings` — `BookingStatus` enum, `bookings` table, and `CHECK` constraints
