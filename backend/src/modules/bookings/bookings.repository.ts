import type { PrismaClient } from '@prisma/client';
import { ConflictError, ForbiddenError, NotFoundError } from '../../domain/errors';
import { evaluatePromotionEligibility } from '../promotions/promo-evaluator';

export interface BookingEventSummary {
  name: string;
  venue: string;
  eventDate: Date;
  eventCode: string;
  deletedAt: Date | null;
}

export interface BookingWithEventRecord {
  id: string;
  userId: string;
  eventId: string;
  ticketTierId?: string | null;
  ticketTierName?: string | null;
  promotionId?: string | null;
  promoCode?: string | null;
  tickets: number;
  unitPriceCents: number;
  subtotalCents?: number | null;
  discountCents?: number;
  totalPriceCents: number;
  status: 'CONFIRMED' | 'CANCELLED';
  bookedAt: Date;
  cancelledAt: Date | null;
  event: BookingEventSummary;
}

export interface BookingRepository {
  createBookingAtomic(input: {
    userId: string;
    eventId: string;
    tickets: number;
    ticketTierId?: string;
    promoCode?: string;
    now: Date;
  }): Promise<BookingWithEventRecord>;

  findByUser(input: {
    userId: string;
    status?: 'CONFIRMED' | 'CANCELLED';
    page: number;
    limit: number;
  }): Promise<{ items: BookingWithEventRecord[]; total: number }>;

  cancelBookingAtomic(input: {
    bookingId: string;
    userId: string;
    now: Date;
  }): Promise<BookingWithEventRecord>;
}

const EVENT_SUMMARY_SELECT = {
  name: true,
  venue: true,
  eventDate: true,
  eventCode: true,
  deletedAt: true,
} as const;

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createBookingAtomic(input: {
    userId: string;
    eventId: string;
    tickets: number;
    ticketTierId?: string;
    promoCode?: string;
    now: Date;
  }): Promise<BookingWithEventRecord> {
    return this.prisma.$transaction(async (tx) => {
      let unitPriceCents = 0;
      let resolvedTierId: string | null = null;
      let resolvedTierName: string | null = null;

      if (input.ticketTierId) {
        const tierClaimed = await tx.$queryRaw<Array<{ price_cents: number; name: string }>>`
          UPDATE ticket_tiers
          SET available_qty = available_qty - ${input.tickets},
              sold_quantity = sold_quantity + ${input.tickets},
              updated_at = NOW()
          WHERE id = ${input.ticketTierId}::uuid
            AND event_id = ${input.eventId}::uuid
            AND is_active = true
            AND (sale_starts_at IS NULL OR sale_starts_at <= ${input.now})
            AND (sale_ends_at IS NULL OR sale_ends_at >= ${input.now})
            AND available_qty >= ${input.tickets}
          RETURNING price_cents, name
        `;

        const tierRow = tierClaimed[0];
        if (!tierRow) {
          const [event, tier] = await Promise.all([
            tx.event.findUnique({
              where: { id: input.eventId },
              select: { deletedAt: true, isPublished: true, eventDate: true },
            }),
            tx.ticketTier.findUnique({
              where: { id: input.ticketTierId },
              select: {
                eventId: true,
                name: true,
                isActive: true,
                saleStartsAt: true,
                saleEndsAt: true,
                availableQty: true,
              },
            }),
          ]);

          if (!event || event.deletedAt !== null || !event.isPublished) {
            throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
          }
          if (event.eventDate.getTime() <= input.now.getTime()) {
            throw new ConflictError('This event has already started.', 'EVENT_STARTED');
          }
          if (!tier || tier.eventId !== input.eventId) {
            throw new NotFoundError('Ticket category not found.', 'TIER_NOT_FOUND');
          }
          if (
            !tier.isActive ||
            (tier.saleStartsAt && tier.saleStartsAt.getTime() > input.now.getTime()) ||
            (tier.saleEndsAt && tier.saleEndsAt.getTime() < input.now.getTime())
          ) {
            throw new ConflictError(
              `Ticket sales for "${tier.name}" are currently closed.`,
              'TIER_NOT_ON_SALE',
            );
          }
          throw new ConflictError(
            `Only ${tier.availableQty} tickets available in "${tier.name}".`,
            'INSUFFICIENT_SEATS',
          );
        }

        const eventUpdated = await tx.$queryRaw<Array<{ id: string }>>`
          UPDATE events
          SET seats_available = GREATEST(0, seats_available - ${input.tickets}),
              updated_at = NOW()
          WHERE id = ${input.eventId}::uuid
            AND deleted_at IS NULL
            AND is_published = true
            AND event_date > ${input.now}
          RETURNING id
        `;
        if (!eventUpdated[0]) {
          const event = await tx.event.findUnique({
            where: { id: input.eventId },
            select: { deletedAt: true, isPublished: true, eventDate: true },
          });
          if (!event || event.deletedAt !== null || !event.isPublished) {
            throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
          }
          throw new ConflictError('This event has already started.', 'EVENT_STARTED');
        }

        unitPriceCents = tierRow.price_cents;
        resolvedTierId = input.ticketTierId;
        resolvedTierName = tierRow.name;
      } else {
        const claimed = await tx.$queryRaw<Array<{ price_cents: number }>>`
          UPDATE events
          SET seats_available = seats_available - ${input.tickets},
              updated_at = NOW()
          WHERE id = ${input.eventId}::uuid
            AND deleted_at IS NULL
            AND is_published = true
            AND event_date > ${input.now}
            AND seats_available >= ${input.tickets}
          RETURNING price_cents
        `;

        const row = claimed[0];
        if (!row) {
          const event = await tx.event.findUnique({
            where: { id: input.eventId },
            select: { deletedAt: true, isPublished: true, eventDate: true, seatsAvailable: true },
          });

          if (!event || event.deletedAt !== null || !event.isPublished) {
            throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
          }
          if (event.eventDate.getTime() <= input.now.getTime()) {
            throw new ConflictError('This event has already started.', 'EVENT_STARTED');
          }
          throw new ConflictError(
            `Only ${event.seatsAvailable} seats are available for this event.`,
            'INSUFFICIENT_SEATS',
          );
        }
        unitPriceCents = row.price_cents;
      }

      const subtotalCents = unitPriceCents * input.tickets;
      let promotionId: string | null = null;
      let promoCode: string | null = null;
      let discountCents = 0;
      let totalPriceCents = subtotalCents;

      if (input.promoCode) {
        const promoRows = await tx.$queryRaw<
          Array<{
            id: string;
            code: string;
            title: string;
            discount_type: string;
            discount_value: number;
            max_discount_cents: number | null;
            min_booking_amount_cents: number;
            min_tickets: number;
            total_usage_limit: number | null;
            per_user_usage_limit: number | null;
            applicable_categories: string[];
            applicable_cities: string[];
            applicable_event_ids: string[];
            starts_at: Date | null;
            expires_at: Date | null;
            is_active: boolean;
          }>
        >`
          SELECT
            id, code, title, discount_type, discount_value, max_discount_cents,
            min_booking_amount_cents, min_tickets, total_usage_limit, per_user_usage_limit,
            applicable_categories, applicable_cities, applicable_event_ids,
            starts_at, expires_at, is_active
          FROM promotions
          WHERE UPPER(code) = UPPER(${input.promoCode.trim()})
          FOR UPDATE
        `;

        const lockedPromo = promoRows[0];
        const evMeta = await tx.event.findUnique({
          where: { id: input.eventId },
          select: { id: true, category: true, city: true },
        });

        let globalRedemptions = 0;
        let userRedemptions = 0;
        if (lockedPromo) {
          const [gCount, uCount] = await Promise.all([
            tx.promotionRedemption.count({
              where: { promotionId: lockedPromo.id, status: 'APPLIED' },
            }),
            tx.promotionRedemption.count({
              where: { promotionId: lockedPromo.id, userId: input.userId, status: 'APPLIED' },
            }),
          ]);
          globalRedemptions = gCount;
          userRedemptions = uCount;
        }

        const evaluated = evaluatePromotionEligibility({
          promotion: lockedPromo
            ? {
                id: lockedPromo.id,
                code: lockedPromo.code,
                title: lockedPromo.title,
                discountType: lockedPromo.discount_type,
                discountValue: lockedPromo.discount_value,
                maxDiscountCents: lockedPromo.max_discount_cents,
                minBookingAmountCents: lockedPromo.min_booking_amount_cents,
                minTickets: lockedPromo.min_tickets,
                totalUsageLimit: lockedPromo.total_usage_limit,
                perUserUsageLimit: lockedPromo.per_user_usage_limit,
                applicableCategories: lockedPromo.applicable_categories ?? [],
                applicableCities: lockedPromo.applicable_cities ?? [],
                applicableEventIds: lockedPromo.applicable_event_ids ?? [],
                startsAt: lockedPromo.starts_at,
                expiresAt: lockedPromo.expires_at,
                isActive: lockedPromo.is_active,
              }
            : null,
          event: evMeta ?? { id: input.eventId, category: '', city: '' },
          tickets: input.tickets,
          subtotalCents,
          now: input.now,
          globalRedemptions,
          userRedemptions,
        });

        promotionId = evaluated.promotionId;
        promoCode = evaluated.promoCode;
        discountCents = evaluated.discountCents;
        totalPriceCents = evaluated.finalTotalCents;
      }

      const createdBooking = await tx.booking.create({
        data: {
          userId: input.userId,
          eventId: input.eventId,
          ticketTierId: resolvedTierId,
          ticketTierName: resolvedTierName,
          promotionId,
          promoCode,
          tickets: input.tickets,
          unitPriceCents,
          subtotalCents,
          discountCents,
          totalPriceCents,
          status: 'CONFIRMED',
          bookedAt: input.now,
        },
        include: {
          event: { select: EVENT_SUMMARY_SELECT },
        },
      });

      if (promotionId && promoCode) {
        await tx.promotionRedemption.create({
          data: {
            promotionId,
            bookingId: createdBooking.id,
            userId: input.userId,
            eventId: input.eventId,
            promoCode,
            discountAmountCents: discountCents,
            status: 'APPLIED',
            redeemedAt: input.now,
          },
        });
      }

      return createdBooking;
    });
  }

  async findByUser(input: {
    userId: string;
    status?: 'CONFIRMED' | 'CANCELLED';
    page: number;
    limit: number;
  }): Promise<{ items: BookingWithEventRecord[]; total: number }> {
    const where = {
      userId: input.userId,
      ...(input.status ? { status: input.status } : {}),
    };

    const skip = (input.page - 1) * input.limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
        skip,
        take: input.limit,
        include: {
          event: { select: EVENT_SUMMARY_SELECT },
        },
      }),
      this.prisma.booking.count({ where }),
    ]);

    return { items, total };
  }

  async cancelBookingAtomic(input: {
    bookingId: string;
    userId: string;
    now: Date;
  }): Promise<BookingWithEventRecord> {
    return this.prisma.$transaction(async (tx) => {
      const lockedRows = await tx.$queryRaw<
        Array<{
          id: string;
          user_id: string;
          event_id: string;
          ticket_tier_id: string | null;
          tickets: number;
          status: string;
        }>
      >`
        SELECT id, user_id, event_id, ticket_tier_id, tickets, status::text
        FROM bookings
        WHERE id = ${input.bookingId}::uuid
        FOR UPDATE
      `;

      const locked = lockedRows[0];
      if (!locked) {
        throw new NotFoundError('Booking not found.', 'BOOKING_NOT_FOUND');
      }
      if (locked.user_id !== input.userId) {
        throw new ForbiddenError('You can only cancel your own bookings.', 'NOT_BOOKING_OWNER');
      }
      if (locked.status === 'CANCELLED') {
        throw new ConflictError('Booking has already been cancelled.', 'ALREADY_CANCELLED');
      }

      const event = await tx.event.findUnique({
        where: { id: locked.event_id },
        select: { eventDate: true },
      });

      if (!event || event.eventDate.getTime() <= input.now.getTime()) {
        throw new ConflictError('Cannot cancel after the event has started.', 'EVENT_STARTED');
      }

      if (locked.ticket_tier_id) {
        const restoredTiers = await tx.$queryRaw<Array<{ is_active: boolean }>>`
          UPDATE ticket_tiers
          SET available_qty = available_qty + ${locked.tickets},
              sold_quantity = GREATEST(0, sold_quantity - ${locked.tickets}),
              updated_at = NOW()
          WHERE id = ${locked.ticket_tier_id}::uuid
          RETURNING is_active
        `;
        if (restoredTiers[0]?.is_active) {
          await tx.$executeRaw`
            UPDATE events
            SET seats_available = seats_available + ${locked.tickets},
                updated_at = NOW()
            WHERE id = ${locked.event_id}::uuid
          `;
        }
      } else {
        await tx.$executeRaw`
          UPDATE events
          SET seats_available = seats_available + ${locked.tickets},
              updated_at = NOW()
          WHERE id = ${locked.event_id}::uuid
        `;
      }

      await tx.promotionRedemption.updateMany({
        where: { bookingId: locked.id, status: 'APPLIED' },
        data: { status: 'REVERSED', reversedAt: input.now },
      });

      return tx.booking.update({
        where: { id: locked.id },
        data: {
          status: 'CANCELLED',
          cancelledAt: input.now,
        },
        include: {
          event: { select: EVENT_SUMMARY_SELECT },
        },
      });
    });
  }
}
