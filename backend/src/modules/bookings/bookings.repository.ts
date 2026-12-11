import type { PrismaClient } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../domain/errors';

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
          AND event_date > ${input.now}
          AND seats_available >= ${input.tickets}
        RETURNING price_cents
      `;

      const row = claimed[0];
      if (!row) {
        const event = await tx.event.findUnique({
          where: { id: input.eventId },
          select: { deletedAt: true, eventDate: true, seatsAvailable: true },
        });

        if (!event || event.deletedAt !== null) {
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

  async cancelBookingAtomic(_input: {
    bookingId: string;
    userId: string;
    now: Date;
  }): Promise<BookingWithEventRecord> {
    throw new Error('Not implemented');
  }
}
