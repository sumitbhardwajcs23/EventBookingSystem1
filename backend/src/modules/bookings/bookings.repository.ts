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
  tickets: number;
  unitPriceCents: number;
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
    now: Date;
  }): Promise<BookingWithEventRecord> {
    return this.prisma.$transaction(async (tx) => {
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

      const unitPriceCents = row.price_cents;
      const totalPriceCents = unitPriceCents * input.tickets;

      return tx.booking.create({
        data: {
          userId: input.userId,
          eventId: input.eventId,
          tickets: input.tickets,
          unitPriceCents,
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
          tickets: number;
          status: string;
        }>
      >`
        SELECT id, user_id, event_id, tickets, status::text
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

      await tx.$executeRaw`
        UPDATE events
        SET seats_available = seats_available + ${locked.tickets},
            updated_at = NOW()
        WHERE id = ${locked.event_id}::uuid
      `;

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
