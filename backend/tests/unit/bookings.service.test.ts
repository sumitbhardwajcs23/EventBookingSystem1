import { randomUUID } from 'crypto';
import type { Clock } from '../../src/domain/clock';
import { ConflictError, NotFoundError } from '../../src/domain/errors';
import type {
  BookingRepository,
  BookingWithEventRecord,
} from '../../src/modules/bookings/bookings.repository';
import { BookingService } from '../../src/modules/bookings/bookings.service';
import type { EventRecord } from '../../src/modules/events/events.repository';

class FakeClock implements Clock {
  constructor(private current: Date) {}
  now(): Date {
    return new Date(this.current.getTime());
  }
  setNow(date: Date): void {
    this.current = date;
  }
}

class InMemoryBookingRepository implements BookingRepository {
  public readonly bookings: BookingWithEventRecord[] = [];
  constructor(public readonly events: EventRecord[]) {}

  async createBookingAtomic(input: {
    userId: string;
    eventId: string;
    tickets: number;
    now: Date;
  }): Promise<BookingWithEventRecord> {
    const event = this.events.find((e) => e.id === input.eventId);
    if (!event || event.deletedAt !== null) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }
    if (event.eventDate.getTime() <= input.now.getTime()) {
      throw new ConflictError('This event has already started.', 'EVENT_STARTED');
    }
    if (event.seatsAvailable < input.tickets) {
      throw new ConflictError(
        `Only ${event.seatsAvailable} seats are available for this event.`,
        'INSUFFICIENT_SEATS',
      );
    }

    event.seatsAvailable -= input.tickets;
    const record: BookingWithEventRecord = {
      id: randomUUID(),
      userId: input.userId,
      eventId: event.id,
      tickets: input.tickets,
      unitPriceCents: event.priceCents,
      totalPriceCents: event.priceCents * input.tickets,
      status: 'CONFIRMED',
      bookedAt: input.now,
      cancelledAt: null,
      event: {
        name: event.name,
        venue: event.venue,
        eventDate: event.eventDate,
        eventCode: event.eventCode,
        deletedAt: event.deletedAt,
      },
    };
    this.bookings.push(record);
    return record;
  }

  async findByUser(input: {
    userId: string;
    status?: 'CONFIRMED' | 'CANCELLED';
    page: number;
    limit: number;
  }): Promise<{ items: BookingWithEventRecord[]; total: number }> {
    const filtered = this.bookings
      .filter((b) => b.userId === input.userId && (!input.status || b.status === input.status))
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime());

    const offset = (input.page - 1) * input.limit;
    return {
      items: filtered.slice(offset, offset + input.limit),
      total: filtered.length,
    };
  }
}

describe('BookingService', () => {
  const fixedNow = new Date('2026-12-11T10:00:00.000Z');
  const userId = randomUUID();
  const otherUserId = randomUUID();
  let clock: FakeClock;
  let event: EventRecord;
  let repo: InMemoryBookingRepository;
  let service: BookingService;

  beforeEach(() => {
    clock = new FakeClock(fixedNow);
    event = {
      id: randomUUID(),
      eventCode: 'CON-001',
      name: 'Indie Rock Night',
      venue: 'Delhi',
      category: 'concert',
      eventDate: new Date('2027-02-14T13:30:00.000Z'),
      priceCents: 149900,
      totalSeats: 10,
      seatsAvailable: 10,
      deletedAt: null,
      createdBy: randomUUID(),
      createdAt: fixedNow,
      updatedAt: fixedNow,
    };
    repo = new InMemoryBookingRepository([event]);
    service = new BookingService(repo, clock);
  });

  it('books N tickets atomically, snapshots price, and computes canCancel', async () => {
    const booking = await service.bookTickets(userId, event.id, 2);

    expect(booking).toEqual({
      id: expect.any(String),
      eventId: event.id,
      event: {
        name: 'Indie Rock Night',
        venue: 'Delhi',
        eventDate: event.eventDate.toISOString(),
        eventCode: 'CON-001',
      },
      tickets: 2,
      unitPrice: 1499,
      totalPrice: 2998,
      bookedAt: fixedNow.toISOString(),
      status: 'confirmed',
      cancelledAt: null,
      canCancel: true,
    });
    expect(event.seatsAvailable).toBe(8);

    // Price changes later do not affect existing booking snapshot
    event.priceCents = 250000;
    const history = await service.getMyBookings(userId, {});
    expect(history.data[0]?.unitPrice).toBe(1499);
    expect(history.data[0]?.totalPrice).toBe(2998);
  });

  it('rejects non-positive or non-integer ticket counts with 400 INVALID_TICKET_COUNT', async () => {
    for (const bad of [0, -1, 1.5, Number.NaN]) {
      await expect(service.bookTickets(userId, event.id, bad)).rejects.toMatchObject({
        statusCode: 400,
        code: 'INVALID_TICKET_COUNT',
      });
    }
    expect(event.seatsAvailable).toBe(10);
  });

  it('allows booking exact remaining seats and rejects subsequent bookings with 409 INSUFFICIENT_SEATS', async () => {
    await service.bookTickets(userId, event.id, 10);
    expect(event.seatsAvailable).toBe(0);

    await expect(service.bookTickets(otherUserId, event.id, 1)).rejects.toMatchObject({
      statusCode: 409,
      code: 'INSUFFICIENT_SEATS',
    });
  });

  it('rejects booking for started event with 409 EVENT_STARTED', async () => {
    clock.setNow(event.eventDate);
    await expect(service.bookTickets(userId, event.id, 1)).rejects.toMatchObject({
      statusCode: 409,
      code: 'EVENT_STARTED',
    });
  });

  it('rejects booking for missing or soft-deleted event with 404 EVENT_NOT_FOUND', async () => {
    await expect(service.bookTickets(userId, randomUUID(), 1)).rejects.toThrow(NotFoundError);

    event.deletedAt = fixedNow;
    await expect(service.bookTickets(userId, event.id, 1)).rejects.toMatchObject({
      statusCode: 404,
      code: 'EVENT_NOT_FOUND',
    });
  });

  it('returns only caller bookings newest first with status filter and pagination', async () => {
    await service.bookTickets(userId, event.id, 1);
    clock.setNow(new Date('2026-12-11T11:00:00.000Z'));
    await service.bookTickets(userId, event.id, 2);
    await service.bookTickets(otherUserId, event.id, 3);

    const mine = await service.getMyBookings(userId, { status: 'confirmed', page: 1, limit: 10 });
    expect(mine.total).toBe(2);
    expect(mine.data.map((b) => b.tickets)).toEqual([2, 1]);
  });
});
