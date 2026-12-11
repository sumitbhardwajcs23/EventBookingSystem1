# API Documentation

**Base URL:** `/api`  
**Content-Type:** `application/json`  
**Authentication:** `Authorization: Bearer <JWT>` (unless marked *Public*)

## Standard Error Format

All errors return:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": []
  }
}
```

---

## 1. Health

### `GET /api/health` *(Public)*
- **200 OK**: `{ "status": "ok" }`

---

## 2. Authentication

Rate limit: **10 requests per minute per IP** (`429 RATE_LIMITED`).

### `POST /api/auth/register` *(Public)*
- **Body**: `{ "name": "Asha Rao", "email": "asha@example.com", "password": "Password1" }`
  - Password requires ≥ 8 characters, at least one letter, and at least one digit.
  - Public registration always assigns `role: "USER"`.
- **201 Created**: `{ "user": { "id": "uuid", "name": "Asha Rao", "email": "asha@example.com", "role": "USER" } }`
- **Errors**: `400 VALIDATION_ERROR`, `409 EMAIL_EXISTS`

### `POST /api/auth/login` *(Public)*
- **Body**: `{ "email": "asha@example.com", "password": "Password1" }`
- **200 OK**: `{ "token": "<HS256 JWT>", "expiresIn": 3600, "user": { "id": "uuid", "name": "Asha Rao", "email": "asha@example.com", "role": "USER" } }`
- **Errors**: `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`, `429 RATE_LIMITED`

---

## 3. Events *(Protected: Bearer JWT)*

### `GET /api/events`
- **Query**: `page` (default `1`), `limit` (default `12`, max `50`), `sort` (`date` | `-date` | `price` | `-price`, default `date`)
- **200 OK**: `{ "data": [Event], "page": 1, "limit": 12, "total": 5, "totalPages": 1 }`
- Returns upcoming (`eventDate > now`), non-deleted events only.

### `GET /api/events/search`
- **Query**: `q`, `name`, `venue`, `category` (`concert` | `conference` | `sports` | `theatre`), `dateFrom`, `dateTo`, `minPrice`, `maxPrice`, `sort`, `page`, `limit`, `includePast` (`true` | `false`, **ADMIN only**)
- **200 OK**: Paginated event list.
- **Errors**: `400 VALIDATION_ERROR` (e.g., `dateFrom > dateTo` or `minPrice > maxPrice`), `403 FORBIDDEN` (non-admin passing `includePast=true`)

### `GET /api/events/:id`
- **200 OK**: Single `Event` object.
- **Errors**: `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `404 EVENT_NOT_FOUND`

### `POST /api/events` *(Admin only)*
- **Body**: `{ "eventCode": "CON-2027-001", "name": "Indie Rock Night", "venue": "JLN Stadium", "category": "concert", "eventDate": "2027-02-14T13:30:00Z", "ticketPrice": 1499, "totalSeats": 200 }`
- **201 Created**: Created `Event` with `seatsAvailable = totalSeats`.
- **Errors**: `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `409 EVENT_CODE_EXISTS`

### `PUT /api/events/:id` *(Admin only)*
- **Body**: Partial update of `eventCode`, `name`, `venue`, `category`, `eventDate`, `ticketPrice`, `totalSeats`.
- **200 OK**: Updated `Event`.
- **Errors**: `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 EVENT_NOT_FOUND`, `409 EVENT_CODE_EXISTS`, `409 SEATS_BELOW_SOLD`

### `DELETE /api/events/:id` *(Admin only)*
- **204 No Content** (soft delete; preserves booking history and reserves `eventCode`).
- **Errors**: `403 FORBIDDEN`, `404 EVENT_NOT_FOUND`

### `POST /api/events/:id/add-seats` *(Admin only)*
- **Body**: `{ "seats": 50 }`
- **200 OK**: Updated `Event`.
- **Errors**: `400 INVALID_SEAT_COUNT`, `403 FORBIDDEN`, `404 EVENT_NOT_FOUND`

---

## 4. Bookings *(Protected: Bearer JWT)*

### `POST /api/events/:id/book`
- **Body**: `{ "tickets": 2 }`
- **201 Created**: `Booking` object with price snapshot (`unitPrice`, `totalPrice`), `status: "confirmed"`, `canCancel: true`.
- **Errors**: `400 INVALID_TICKET_COUNT`, `401 UNAUTHENTICATED`, `404 EVENT_NOT_FOUND`, `409 EVENT_STARTED`, `409 INSUFFICIENT_SEATS`

### `GET /api/bookings/me`
- **Query**: `status` (`confirmed` | `cancelled`), `page`, `limit`
- **200 OK**: Paginated list of caller's bookings ordered newest first.

### `POST /api/bookings/:id/cancel`
- **200 OK**: Updated `Booking` with `status: "cancelled"`, `cancelledAt`, `canCancel: false`.
- **Errors**: `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 NOT_BOOKING_OWNER`, `404 BOOKING_NOT_FOUND`, `409 EVENT_STARTED`, `409 ALREADY_CANCELLED`
