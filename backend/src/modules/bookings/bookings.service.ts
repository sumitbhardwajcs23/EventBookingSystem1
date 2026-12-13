import type { Clock } from '../../domain/clock';
import { ValidationError } from '../../domain/errors';
import type { BookingStatus, PaginatedResult } from '../../domain/types';
import type { BookingRepository, BookingWithEventRecord } from './bookings.repository';

export interface PublicBooking {
  id: string;
  eventId: string;
  ticketTierId: string | null;
  ticketTierName: string | null;
  promoCode: string | null;
  event: {
    name: string;
    venue: string;
    eventDate: string;
    eventCode: string;
  };
  tickets: number;
  unitPrice: number;
  subtotal: number;
  discountAmount: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  cancelledAt: string | null;
  canCancel: boolean;
}

export interface GetMyBookingsInput {
  status?: BookingStatus;
  page?: number;
  limit?: number;
}

function centsToDecimal(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

export function toPublicBooking(record: BookingWithEventRecord, now: Date): PublicBooking {
  const status: BookingStatus = record.status === 'CONFIRMED' ? 'confirmed' : 'cancelled';
  const canCancel =
    record.status === 'CONFIRMED' && now.getTime() < record.event.eventDate.getTime();

  return {
    id: record.id,
    eventId: record.eventId,
    ticketTierId: record.ticketTierId ?? null,
    ticketTierName: record.ticketTierName ?? null,
    promoCode: record.promoCode ?? null,
    event: {
      name: record.event.name,
      venue: record.event.venue,
      eventDate: record.event.eventDate.toISOString(),
      eventCode: record.event.eventCode,
    },
    tickets: record.tickets,
    unitPrice: centsToDecimal(record.unitPriceCents),
    subtotal: centsToDecimal(record.subtotalCents ?? record.unitPriceCents * record.tickets),
    discountAmount: centsToDecimal(record.discountCents ?? 0),
    totalPrice: centsToDecimal(record.totalPriceCents),
    bookedAt: record.bookedAt.toISOString(),
    status,
    cancelledAt: record.cancelledAt ? record.cancelledAt.toISOString() : null,
    canCancel,
  };
}

export class BookingService {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly clock: Clock,
  ) {}

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
    options?: { ticketTierId?: string; promoCode?: string },
  ): Promise<PublicBooking> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError(
        'Ticket count must be an integer greater than or equal to 1.',
        [{ field: 'tickets', message: 'Tickets must be an integer >= 1' }],
        'INVALID_TICKET_COUNT',
      );
    }

    const now = this.clock.now();
    const created = await this.bookingRepository.createBookingAtomic({
      userId,
      eventId,
      tickets,
      ...(options?.ticketTierId ? { ticketTierId: options.ticketTierId } : {}),
      ...(options?.promoCode ? { promoCode: options.promoCode } : {}),
      now,
    });

    return toPublicBooking(created, now);
  }

  async getMyBookings(
    userId: string,
    input: GetMyBookingsInput,
  ): Promise<PaginatedResult<PublicBooking>> {
    const page = input.page ?? 1;
    const limit = Math.min(Math.max(input.limit ?? 12, 1), 50);
    const dbStatus = input.status
      ? input.status === 'confirmed'
        ? 'CONFIRMED'
        : 'CANCELLED'
      : undefined;

    const result = await this.bookingRepository.findByUser({
      userId,
      page,
      limit,
      ...(dbStatus ? { status: dbStatus } : {}),
    });

    const now = this.clock.now();
    return {
      data: result.items.map((item) => toPublicBooking(item, now)),
      page,
      limit,
      total: result.total,
      totalPages: Math.ceil(result.total / limit),
    };
  }

  async cancelBooking(userId: string, bookingId: string): Promise<PublicBooking> {
    const now = this.clock.now();
    const cancelled = await this.bookingRepository.cancelBookingAtomic({
      bookingId,
      userId,
      now,
    });
    return toPublicBooking(cancelled, now);
  }
}
