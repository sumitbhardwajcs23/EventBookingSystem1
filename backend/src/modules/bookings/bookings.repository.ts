import type { PrismaClient } from '@prisma/client';
import { ConflictError, ForbiddenError, NotFoundError } from '../../domain/errors';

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
      const totalPriceCents = subtotalCents;

      return tx.booking.create({
        data: {
          userId: input.userId,
          eventId: input.eventId,
          ticketTierId: resolvedTierId,
          ticketTierName: resolvedTierName,
          tickets: input.tickets,
          unitPriceCents,
          subtotalCents,
          discountCents: 0,
          totalPriceCents,
          status: 'CONFIRMED',
          bookedAt: input.now,
        },
        include: {
          event: { select: EVENT_SUMMARY_SELECT },
        },
      });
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
