# StagePass Admin Dashboard — Implementation Plan (Ticket Inventory, Offers & Promotions, Category Utilization)

**Branch:** `feature/admin-dashboard-functional-modules`

## 1. Repository Audit & Root Causes

### Module 1: Ticket Inventory Management
- **Current State:**
  - `AdminOverviewPage.tsx` renders a read-only category summary card (`Ticket Inventory`) computed from `Event.totalSeats` and `Event.seatsAvailable`.
  - `AdminEventsPage.tsx` supports only single-tier event pricing (`Event.priceCents`) and coarse `POST /api/events/:id/add-seats` seat increments.
- **Root Causes:**
  1. No `TicketTier` database model exists to store per-event ticket categories (e.g., `General Admission`, `Standard`, `Premium`, `VIP`, `Early Bird`, `Student`, `Group Package`) with individual price, total/available/sold/reserved quantities, sale window, and active toggle.
  2. No `InventoryAdjustment` audit log table exists for tracking admin stock, price, and status changes.
  3. No backend endpoints exist under `/api/admin/inventory` (or event tier endpoints) for CRUD, transactional seat adjustments, and audit history.
  4. `PrismaBookingRepository.createBookingAtomic` and `cancelBookingAtomic` only update `events.seats_available` directly rather than reserving/restoring `ticket_tiers` atomically alongside `events`.
  5. No dedicated `/admin/inventory` admin page or booking-flow ticket category selector exists in the frontend.

### Module 2: Offers & Promotions Management
- **Current State:**
  - `Promotion` stores basic display fields (`code`, `title`, `description`, `badgeText`, `discountLabel`, `discountType`, `discountValue`, `minTickets`, `startsAt`, `expiresAt`, `isActive`) and `AdminOffersPage.tsx` allows basic CRUD.
- **Root Causes:**
  1. Promotions are completely disconnected from booking and checkout: `bookTicketsBodySchema`, `BookingService`, `Booking`, `EventDetailsPage.tsx`, and `BookingModal.tsx` do not accept, validate, calculate, or persist promo codes or discount snapshots.
  2. `Promotion` lacks `maxDiscountCents`, `minBookingAmountCents`, `totalUsageLimit`, `perUserUsageLimit`, `applicableCategories`, `applicableCities`, and `applicableEventIds`.
  3. No `PromotionRedemption` table exists to track per-user and global redemptions, prevent duplicate/over-limit concurrent redemptions (`SELECT ... FOR UPDATE`), or reverse redemptions upon eligible booking cancellation.
  4. Admin Offers lacks KPI summary cards (Total/Active/Scheduled/Expired/Redemptions/Discount Given), search/status/expiry filters, and redemption history/analytics endpoints.

### Module 3: Category Utilization Analytics
- **Current State:**
  - `AdminReportsPage.tsx` renders a static 4-column `Category Utilization` table (`totalSeats`, `avgPrice`, `availableSeats`, `salesRate`) backed by an unfiltered `inventorySummary` loop in `PrismaAdminRepository.getStats`.
- **Root Causes:**
  1. `inventorySummary` has no filters (`dateFrom`, `dateTo`, `category`, `city`, `status`), calculates sold counts from seat differences instead of confirmed bookings (`status = 'CONFIRMED'`), and omits `upcomingEvents`, `completedEvents`, `bookingCount`, `revenue`, `utilizationPercentage`, and `performanceStatus`.
  2. No dedicated `/api/admin/analytics/categories` endpoint exists for filtered category utilization, booking trends over time, or data-driven insights.
  3. Frontend lacks a dedicated `/admin/analytics/categories` dashboard with filter controls, sortable Category Performance table, multi-chart views (ticket sales bar, revenue bar, utilization %, category distribution, booking trend), and genuine data-backed insights.

---

## 2. Database Schema Changes (`backend/prisma/schema.prisma`)

New Prisma migration: `add_admin_functional_modules`
1. **`TicketTier` (`ticket_tiers`)**:
   - `id`, `eventId` (FK → `events.id`), `name` (`@@unique([eventId, name])`), `description`, `priceCents`, `totalQuantity`, `availableQty`, `soldQuantity`, `reservedQty`, `saleStartsAt`, `saleEndsAt`, `isActive`, `sortOrder`, `createdAt`, `updatedAt`.
   - PostgreSQL `CHECK` constraints: non-negative prices/quantities and `sold_quantity + reserved_qty <= total_quantity`, `available_qty <= total_quantity`.
2. **`InventoryAdjustment` (`inventory_adjustments`)**:
   - Audit records linking `eventId`, optional `ticketTierId`, and `adjustedBy` (`User.id`), storing `action`, `deltaQty`, `previousQty`, `newQty`, `reason`, `createdAt`.
3. **`Promotion` extensions (`promotions`)**:
   - `maxDiscountCents`, `minBookingAmountCents`, `totalUsageLimit`, `perUserUsageLimit`, `applicableCategories` (`String[]`), `applicableCities` (`String[]`), `applicableEventIds` (`String[]`).
4. **`PromotionRedemption` (`promotion_redemptions`)**:
   - `id`, `promotionId`, `bookingId` (`@unique`), `userId`, `eventId`, `promoCode`, `discountAmountCents`, `status` (`APPLIED` | `REVERSED`), `redeemedAt`, `reversedAt`.
5. **`Booking` extensions (`bookings`)**:
   - Nullable `ticketTierId`, `ticketTierName`, `promotionId`, `promoCode`, `subtotalCents`, and `discountCents` (`@default(0)`).

---

## 3. API Specification Additions & Extensions

All `/api/admin/*` endpoints require `authenticate` + `requireRole('ADMIN')`.

### Ticket Inventory
- `GET /api/admin/inventory?eventId=` — Overview KPIs (`totalTickets`, `soldTickets`, `availableTickets`, `reservedTickets`, `cancelledTickets`, `utilizationPercentage`), event list selector summary, tiers for selected/all events, and recent adjustment history.
- `GET /api/events/:id/tiers` — Public read of active ticket tiers for an event (used on `EventDetailsPage` & `BookingModal`).
- `POST /api/admin/inventory/tiers` — Create ticket tier for an event (transactional + syncs `Event.totalSeats` / `Event.seatsAvailable` + logs `InventoryAdjustment`).
- `PATCH /api/admin/inventory/tiers/:tierId` — Edit tier metadata, price, active toggle, sale window, or quantity adjustment (rejects reducing below `sold + reserved`).
- `DELETE /api/admin/inventory/tiers/:tierId` — Rejects deletion if `soldQuantity > 0` or `reservedQuantity > 0`.

### Offers & Promotions
- `GET /api/admin/promotions` — Extended with KPI summary (`totalOffers`, `activeOffers`, `scheduledOffers`, `expiredOffers`, `totalRedemptions`, `totalDiscountGiven`) + per-offer analytics (`redemptionCount`, `uniqueUsers`, `totalDiscountGiven`, `remainingUses`).
- `GET /api/admin/promotions/:id/redemptions` — Paginated/listed redemption history for an offer.
- `POST /api/promotions/validate` (authenticated or guest-friendly preview; per-user check when authenticated) — Validates promo code against `eventId`, `tickets`, optional `ticketTierId` / `subtotal`, returning computed `discountAmount`, `finalTotal`, and status message.
- `POST /api/events/:id/book` — Extended to accept optional `ticketTierId` and `promoCode`, enforcing atomic tier decrement + locked `FOR UPDATE` promo redemption inside one Prisma transaction.
- `POST /api/bookings/:id/cancel` — Restores tier seats and reverses any applied `PromotionRedemption` atomically.

### Category Utilization Analytics
- `GET /api/admin/analytics/categories?dateFrom=&dateTo=&category=&city=&status=all|upcoming|completed|active` — Returns filtered category performance rows (computed from confirmed bookings and active events), booking/revenue trend series, and data-verified insights.

---

## 4. Frontend Changes

1. **Sidebar & Routing (`AdminLayout.tsx`, `AppRouter.tsx`)**:
   - Add `Ticket Inventory` (`/admin/inventory`) and `Category Utilization` (`/admin/analytics/categories`) nav links and protected `<AdminRoute>` routes; update `AdminOverviewPage` `Ticket Inventory` link to `/admin/inventory`.
2. **Ticket Inventory (`AdminInventoryPage.tsx`)**:
   - Live stats cards, event selector, ticket category table with create/edit/price/add-stock/adjust-quantity/enable-disable/delete actions, confirmation dialogs, and adjustment audit log table.
   - Public checkout (`EventDetailsPage.tsx`, `BookingModal.tsx`) displays ticket tier options (when configured) and sends selected `ticketTierId`.
3. **Offers & Promotions (`AdminOffersPage.tsx`, `PromotionFormModal.tsx`)**:
   - Stats cards, search + status (`Active`/`Scheduled`/`Expired`/`Inactive`) + expiry filters, full fields (`maxDiscount`, `minBookingAmount`, `totalUsageLimit`, `perUserUsageLimit`, applicable categories/cities/events), redemption history modal, and analytics table.
   - Public checkout (`EventDetailsPage.tsx`, `BookingModal.tsx`, `OffersPage.tsx`) supports copying promo codes, validating/applying codes cleanly with clear server feedback, viewing discount & payable total, and storing discount snapshot on booking confirmation & `MyBookingsPage`.
4. **Category Utilization (`AdminCategoryAnalyticsPage.tsx`, `AdminReportsPage.tsx`)**:
   - Filter bar (`Date From`, `Date To`, `Category`, `City`, `Event Status`), 5 interactive SVG charts (Ticket Sales by Category, Revenue by Category, Utilization %, Category Distribution, Booking Trends), sortable performance table (`Revenue`, `Ticket Sales`, `Utilization`, `Events`), and verified insights panel.

---

## 5. TDD Test Plan (Red → Green → Refactor)

- **Backend (`backend/tests/integration/admin-modules.test.ts` + concurrency extension):**
  - Ticket Inventory: create tier, reject negative price/qty, reject reduction below sold, reject deleting tier with sales, atomic tier booking + concurrent tier oversell protection, cancellation restoration + audit trail.
  - Offers & Promotions: full offer CRUD, invalid/expired/scheduled/inactive/wrong-event/category/city/below-min-amount validation, capped percentage & fixed discount calculation (never negative), global usage limit + per-user limit under concurrent requests, booking discount snapshot + cancellation redemption reversal, admin analytics & redemption history.
  - Category Utilization: accurate confirmed ticket/revenue/utilization aggregation, cancelled booking exclusion, zero-capacity safety, date/category/city/status filters, empty DB behavior, non-admin 403 enforcement.
- **Frontend (`frontend/src/test/admin-functional-modules.test.tsx` + `mswServer.ts` updates):**
  - Ticket Inventory UI workflow, Offers KPI/filters/redemptions + checkout promo apply & error messages, Category Utilization filters/sorting/charts/empty state, non-admin route redirect protection.
