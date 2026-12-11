import { randomUUID } from 'crypto';
import type { Clock } from '../../src/domain/clock';
import { ForbiddenError, ValidationError } from '../../src/domain/errors';
import type {
  CreateEventRepoInput,
  EventRecord,
  EventRepository,
  EventSearchQuery,
  EventSearchResult,
} from '../../src/modules/events/events.repository';
import { EventService } from '../../src/modules/events/events.service';

class FakeClock implements Clock {
  constructor(private current: Date) {}
  now(): Date {
    return new Date(this.current.getTime());
  }
}

class InMemorySearchEventRepository implements EventRepository {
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

  async update(): Promise<EventRecord> {
    throw new Error('Unused in search unit test');
  }

  async softDelete(): Promise<void> {
    throw new Error('Unused in search unit test');
  }

  async addSeats(): Promise<EventRecord | null> {
    throw new Error('Unused in search unit test');
  }

  async search(query: EventSearchQuery): Promise<EventSearchResult> {
    const filtered = this.events.filter((e) => {
      if (e.deletedAt !== null) return false;
      if (!query.includePast && e.eventDate.getTime() <= query.now.getTime()) return false;
      if (query.q) {
        const needle = query.q.toLowerCase();
        if (!e.name.toLowerCase().includes(needle) && !e.venue.toLowerCase().includes(needle)) {
          return false;
        }
      }
      if (query.name && !e.name.toLowerCase().includes(query.name.toLowerCase())) return false;
      if (query.venue && !e.venue.toLowerCase().includes(query.venue.toLowerCase())) return false;
      if (query.category && e.category !== query.category) return false;
      if (query.dateFrom && e.eventDate.getTime() < query.dateFrom.getTime()) return false;
      if (query.dateTo && e.eventDate.getTime() > query.dateTo.getTime()) return false;
      if (query.minPriceCents !== undefined && e.priceCents < query.minPriceCents) return false;
      if (query.maxPriceCents !== undefined && e.priceCents > query.maxPriceCents) return false;
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      switch (query.sort) {
        case '-date':
          return b.eventDate.getTime() - a.eventDate.getTime();
        case 'price':
          return a.priceCents - b.priceCents;
        case '-price':
          return b.priceCents - a.priceCents;
        case 'date':
        default:
          return a.eventDate.getTime() - b.eventDate.getTime();
      }
    });

    const offset = (query.page - 1) * query.limit;
    return {
      items: sorted.slice(offset, offset + query.limit),
      total: sorted.length,
    };
  }

  async listCities(): Promise<string[]> {
    return [];
  }
}

describe('EventService listing and search', () => {
  const fixedNow = new Date('2026-12-11T10:00:00.000Z');
  const adminId = randomUUID();
  let repo: InMemorySearchEventRepository;
  let service: EventService;

  beforeEach(async () => {
    repo = new InMemorySearchEventRepository();
    service = new EventService(repo, new FakeClock(fixedNow));

    await repo.create({
      eventCode: 'PAST-1',
      name: 'Past Rock',
      description: '',
      venue: 'Delhi',
      address: '',
      city: 'Delhi',
      category: 'concert',
      organizer: 'StagePass Live',
      imageUrl: null,
      isFeatured: false,
      isDemo: false,
      eventDate: new Date('2026-12-01T10:00:00.000Z'),
      priceCents: 100000,
      totalSeats: 50,
      seatsAvailable: 50,
      createdBy: adminId,
    });
    const deleted = await repo.create({
      eventCode: 'DEL-1',
      name: 'Deleted Rock',
      description: '',
      venue: 'Delhi',
      address: '',
      city: 'Delhi',
      category: 'concert',
      organizer: 'StagePass Live',
      imageUrl: null,
      isFeatured: false,
      isDemo: false,
      eventDate: new Date('2027-01-10T10:00:00.000Z'),
      priceCents: 100000,
      totalSeats: 50,
      seatsAvailable: 50,
      createdBy: adminId,
    });
    deleted.deletedAt = fixedNow;

    await repo.create({
      eventCode: 'CON-1',
      name: 'Indie Rock Night',
      description: '',
      venue: 'JLN Stadium, Delhi',
      address: '',
      city: 'Delhi',
      category: 'concert',
      organizer: 'StagePass Live',
      imageUrl: null,
      isFeatured: true,
      isDemo: false,
      eventDate: new Date('2027-02-14T13:30:00.000Z'),
      priceCents: 149900,
      totalSeats: 200,
      seatsAvailable: 200,
      createdBy: adminId,
    });
    await repo.create({
      eventCode: 'CNF-1',
      name: 'DevSummit 2027',
      description: '',
      venue: 'Bharat Mandapam, Delhi',
      address: '',
      city: 'Delhi',
      category: 'conference',
      organizer: 'StagePass Live',
      imageUrl: null,
      isFeatured: true,
      isDemo: false,
      eventDate: new Date('2027-01-20T09:00:00.000Z'),
      priceCents: 499900,
      totalSeats: 500,
      seatsAvailable: 500,
      createdBy: adminId,
    });
    await repo.create({
      eventCode: 'THR-1',
      name: 'The Last Act',
      description: '',
      venue: 'Prithvi Theatre, Mumbai',
      address: '',
      city: 'Mumbai',
      category: 'theatre',
      organizer: 'StagePass Live',
      imageUrl: null,
      isFeatured: false,
      isDemo: false,
      eventDate: new Date('2027-03-05T19:00:00.000Z'),
      priceCents: 80000,
      totalSeats: 120,
      seatsAvailable: 120,
      createdBy: adminId,
    });
  });

  it('lists only upcoming non-deleted events sorted by date ascending with pagination metadata', async () => {
    const page1 = await service.listUpcomingEvents({ page: 1, limit: 2, sort: 'date' });
    expect(page1.total).toBe(3);
    expect(page1.totalPages).toBe(2);
    expect(page1.data.map((e) => e.eventCode)).toEqual(['CNF-1', 'CON-1']);

    const page2 = await service.listUpcomingEvents({ page: 2, limit: 2, sort: 'date' });
    expect(page2.data.map((e) => e.eventCode)).toEqual(['THR-1']);
  });

  it('combines search filters and supports price/date sorting', async () => {
    const res = await service.searchEvents(
      { q: 'delhi', minPrice: 1000, maxPrice: 5000, sort: '-price' },
      'USER',
    );
    expect(res.total).toBe(2);
    expect(res.data.map((e) => e.eventCode)).toEqual(['CNF-1', 'CON-1']);
  });

  it('rejects inverted date or price ranges with ValidationError', async () => {
    await expect(
      service.searchEvents(
        {
          dateFrom: new Date('2027-03-10T00:00:00Z'),
          dateTo: new Date('2027-03-01T00:00:00Z'),
        },
        'USER',
      ),
    ).rejects.toThrow(ValidationError);

    await expect(
      service.searchEvents({ minPrice: 2000, maxPrice: 1000 }, 'USER'),
    ).rejects.toThrow(ValidationError);
  });

  it('allows includePast=true for ADMIN and rejects it for USER with ForbiddenError', async () => {
    await expect(service.searchEvents({ includePast: true }, 'USER')).rejects.toThrow(
      ForbiddenError,
    );

    const adminRes = await service.searchEvents({ includePast: true }, 'ADMIN');
    expect(adminRes.total).toBe(4);
  });
});
