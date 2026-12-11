import { randomUUID } from 'crypto';
import type { Clock } from '../../src/domain/clock';
import { ConflictError, NotFoundError, ValidationError } from '../../src/domain/errors';
import type {
  CreateEventRepoInput,
  EventRecord,
  EventRepository,
  EventSearchResult,
  UpdateEventRepoInput,
} from '../../src/modules/events/events.repository';
import { EventService } from '../../src/modules/events/events.service';

class FakeClock implements Clock {
  constructor(private current: Date) {}
  now(): Date {
    return new Date(this.current.getTime());
  }
}

class InMemoryEventRepository implements EventRepository {
  public readonly events: EventRecord[] = [];

  async findById(id: string): Promise<EventRecord | null> {
    return this.events.find((e) => e.id === id && e.deletedAt === null) ?? null;
  }

  async findByEventCode(eventCode: string): Promise<EventRecord | null> {
    return this.events.find((e) => e.eventCode === eventCode) ?? null;
  }

  async create(input: CreateEventRepoInput): Promise<EventRecord> {
    const now = new Date();
    const record: EventRecord = {
      id: randomUUID(),
      ...input,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.events.push(record);
    return record;
  }

  async update(id: string, input: UpdateEventRepoInput): Promise<EventRecord> {
    const existing = this.events.find((e) => e.id === id && e.deletedAt === null);
    if (!existing) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }

    if (input.totalSeats !== undefined) {
      const sold = existing.totalSeats - existing.seatsAvailable;
      const nextAvailable = input.totalSeats - sold;
      if (nextAvailable < 0) {
        throw new ConflictError(
          'Total seats cannot be reduced below tickets already sold.',
          'SEATS_BELOW_SOLD',
        );
      }
      existing.totalSeats = input.totalSeats;
      existing.seatsAvailable = nextAvailable;
    }

    if (input.eventCode !== undefined) existing.eventCode = input.eventCode;
    if (input.name !== undefined) existing.name = input.name;
    if (input.venue !== undefined) existing.venue = input.venue;
    if (input.category !== undefined) existing.category = input.category;
    if (input.eventDate !== undefined) existing.eventDate = input.eventDate;
    if (input.priceCents !== undefined) existing.priceCents = input.priceCents;
    existing.updatedAt = new Date();

    return { ...existing };
  }

  async softDelete(id: string, deletedAt: Date): Promise<void> {
    const existing = this.events.find((e) => e.id === id && e.deletedAt === null);
    if (existing) {
      existing.deletedAt = deletedAt;
    }
  }

  async addSeats(id: string, seats: number): Promise<EventRecord | null> {
    const existing = this.events.find((e) => e.id === id && e.deletedAt === null);
    if (!existing) return null;
    existing.totalSeats += seats;
    existing.seatsAvailable += seats;
    existing.updatedAt = new Date();
    return { ...existing };
  }

  async search(): Promise<EventSearchResult> {
    return { items: [], total: 0 };
  }

  async listCities(): Promise<string[]> {
    return [];
  }
}

describe('EventService', () => {
  const fixedNow = new Date('2026-12-11T10:00:00.000Z');
  const futureDate = new Date('2027-02-14T13:30:00.000Z');
  const pastDate = new Date('2026-12-01T10:00:00.000Z');
  const adminId = randomUUID();

  let repo: InMemoryEventRepository;
  let service: EventService;

  beforeEach(() => {
    repo = new InMemoryEventRepository();
    service = new EventService(repo, new FakeClock(fixedNow));
  });

  it('creates an event with seatsAvailable = totalSeats and decimal ticketPrice', async () => {
    const created = await service.createEvent(adminId, {
      eventCode: 'CON-2027-001',
      name: 'Indie Rock Night',
      venue: 'JLN Stadium, Delhi',
      category: 'concert',
      eventDate: futureDate,
      ticketPrice: 1499.5,
      totalSeats: 200,
    });

    expect(created).toMatchObject({
      id: expect.any(String),
      eventCode: 'CON-2027-001',
      name: 'Indie Rock Night',
      venue: 'JLN Stadium, Delhi',
      city: 'Delhi',
      category: 'concert',
      eventDate: futureDate.toISOString(),
      ticketPrice: 1499.5,
      totalSeats: 200,
      seatsAvailable: 200,
    });
  });

  it('rejects event creation in the past with ValidationError', async () => {
    await expect(
      service.createEvent(adminId, {
        eventCode: 'CON-PAST',
        name: 'Past Show',
        venue: 'Delhi',
        category: 'concert',
        eventDate: pastDate,
        ticketPrice: 500,
        totalSeats: 50,
      }),
    ).rejects.toThrow(ValidationError);
  });

  it('rejects duplicate eventCode including soft-deleted events with 409 EVENT_CODE_EXISTS', async () => {
    const created = await service.createEvent(adminId, {
      eventCode: 'CON-DUP',
      name: 'First Show',
      venue: 'Delhi',
      category: 'concert',
      eventDate: futureDate,
      ticketPrice: 500,
      totalSeats: 50,
    });
    await service.deleteEvent(created.id);

    await expect(
      service.createEvent(adminId, {
        eventCode: 'CON-DUP',
        name: 'Second Show',
        venue: 'Mumbai',
        category: 'concert',
        eventDate: futureDate,
        ticketPrice: 600,
        totalSeats: 60,
      }),
    ).rejects.toMatchObject({ statusCode: 409, code: 'EVENT_CODE_EXISTS' });
  });

  it('gets an active event and throws 404 EVENT_NOT_FOUND for missing or deleted events', async () => {
    const created = await service.createEvent(adminId, {
      eventCode: 'CON-GET',
      name: 'Gettable Show',
      venue: 'Delhi',
      category: 'concert',
      eventDate: futureDate,
      ticketPrice: 1000,
      totalSeats: 100,
    });

    const fetched = await service.getEventById(created.id);
    expect(fetched.id).toBe(created.id);

    await service.deleteEvent(created.id);
    await expect(service.getEventById(created.id)).rejects.toMatchObject({
      statusCode: 404,
      code: 'EVENT_NOT_FOUND',
    });
  });

  it('allows updating own eventCode, rejects another eventCode with 409, and adjusts seatsAvailable on totalSeats change', async () => {
    const first = await service.createEvent(adminId, {
      eventCode: 'CON-1',
      name: 'First',
      venue: 'Delhi',
      category: 'concert',
      eventDate: futureDate,
      ticketPrice: 1000,
      totalSeats: 100,
    });
    await service.createEvent(adminId, {
      eventCode: 'CON-2',
      name: 'Second',
      venue: 'Mumbai',
      category: 'sports',
      eventDate: futureDate,
      ticketPrice: 1200,
      totalSeats: 50,
    });

    // Simulate 30 tickets sold on first
    repo.events[0]!.seatsAvailable = 70;

    // Updating to own eventCode succeeds and increasing totalSeats by 20 adds 20 available
    const updated = await service.updateEvent(first.id, {
      eventCode: 'CON-1',
      totalSeats: 120,
    });
    expect(updated.totalSeats).toBe(120);
    expect(updated.seatsAvailable).toBe(90);

    // Updating totalSeats below sold (30) -> 409 SEATS_BELOW_SOLD
    await expect(service.updateEvent(first.id, { totalSeats: 25 })).rejects.toMatchObject({
      statusCode: 409,
      code: 'SEATS_BELOW_SOLD',
    });

    // Updating eventCode to CON-2 -> 409 EVENT_CODE_EXISTS
    await expect(service.updateEvent(first.id, { eventCode: 'CON-2' })).rejects.toMatchObject({
      statusCode: 409,
      code: 'EVENT_CODE_EXISTS',
    });
  });

  it('adds seats to both totalSeats and seatsAvailable and rejects invalid counts', async () => {
    const created = await service.createEvent(adminId, {
      eventCode: 'CON-ADD',
      name: 'Add Seats Show',
      venue: 'Delhi',
      category: 'theatre',
      eventDate: futureDate,
      ticketPrice: 800,
      totalSeats: 50,
    });

    const updated = await service.addSeats(created.id, 25);
    expect(updated.totalSeats).toBe(75);
    expect(updated.seatsAvailable).toBe(75);

    await expect(service.addSeats(created.id, 0)).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_SEAT_COUNT',
    });

    await expect(service.addSeats(randomUUID(), 5)).rejects.toMatchObject({
      statusCode: 404,
      code: 'EVENT_NOT_FOUND',
    });
  });

  it('throws 404 EVENT_NOT_FOUND on update/delete for missing events and rejects past date on update', async () => {
    await expect(service.updateEvent(randomUUID(), { name: 'Nope' })).rejects.toMatchObject({
      statusCode: 404,
      code: 'EVENT_NOT_FOUND',
    });
    await expect(service.deleteEvent(randomUUID())).rejects.toMatchObject({
      statusCode: 404,
      code: 'EVENT_NOT_FOUND',
    });

    const created = await service.createEvent(adminId, {
      eventCode: 'CON-UPD-FIELDS',
      name: 'Orig',
      venue: 'Orig Venue',
      category: 'concert',
      eventDate: futureDate,
      ticketPrice: 500,
      totalSeats: 20,
    });

    await expect(service.updateEvent(created.id, { eventDate: pastDate })).rejects.toThrow(
      ValidationError,
    );

    const newFuture = new Date('2027-03-01T18:00:00.000Z');
    const updated = await service.updateEvent(created.id, {
      name: 'Updated Name',
      venue: 'Updated Venue',
      category: 'conference',
      eventDate: newFuture,
      ticketPrice: 750,
    });
    expect(updated).toMatchObject({
      name: 'Updated Name',
      venue: 'Updated Venue',
      category: 'conference',
      eventDate: newFuture.toISOString(),
      ticketPrice: 750,
    });
  });
});
