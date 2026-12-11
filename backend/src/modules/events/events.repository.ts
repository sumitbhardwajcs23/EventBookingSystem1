import type { Prisma, PrismaClient } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../domain/errors';
import type { EventCategory } from '../../domain/types';

export interface EventRecord {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  address: string;
  city: string;
  category: EventCategory;
  imageUrl: string | null;
  isFeatured: boolean;
  eventDate: Date;
  priceCents: number;
  totalSeats: number;
  seatsAvailable: number;
  deletedAt: Date | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEventRepoInput {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  address: string;
  city: string;
  category: EventCategory;
  imageUrl: string | null;
  isFeatured: boolean;
  eventDate: Date;
  priceCents: number;
  totalSeats: number;
  seatsAvailable: number;
  createdBy: string;
}

export interface UpdateEventRepoInput {
  eventCode?: string;
  name?: string;
  description?: string;
  venue?: string;
  address?: string;
  city?: string;
  category?: EventCategory;
  imageUrl?: string | null;
  isFeatured?: boolean;
  eventDate?: Date;
  priceCents?: number;
  totalSeats?: number;
}

export type EventSortOption = 'date' | '-date' | 'price' | '-price';

export interface EventSearchQuery {
  q?: string;
  name?: string;
  venue?: string;
  city?: string;
  category?: EventCategory;
  featured?: boolean;
  dateFrom?: Date;
  dateTo?: Date;
  minPriceCents?: number;
  maxPriceCents?: number;
  includePast: boolean;
  now: Date;
  page: number;
  limit: number;
  sort: EventSortOption;
}

export interface EventSearchResult {
  items: EventRecord[];
  total: number;
}

export interface EventRepository {
  findById(id: string): Promise<EventRecord | null>;
  findByEventCode(eventCode: string): Promise<EventRecord | null>;
  create(input: CreateEventRepoInput): Promise<EventRecord>;
  update(id: string, input: UpdateEventRepoInput): Promise<EventRecord>;
  softDelete(id: string, deletedAt: Date): Promise<void>;
  addSeats(id: string, seats: number): Promise<EventRecord | null>;
  search(query: EventSearchQuery): Promise<EventSearchResult>;
  listCities(now: Date): Promise<string[]>;
}

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<EventRecord | null> {
    return this.prisma.event.findFirst({
      where: { id, deletedAt: null },
    });
  }

  async findByEventCode(eventCode: string): Promise<EventRecord | null> {
    return this.prisma.event.findUnique({
      where: { eventCode },
    });
  }

  async create(input: CreateEventRepoInput): Promise<EventRecord> {
    return this.prisma.event.create({
      data: input,
    });
  }

  async update(id: string, input: UpdateEventRepoInput): Promise<EventRecord> {
    return this.prisma.$transaction(async (tx) => {
      const lockedRows = await tx.$queryRaw<
        Array<{ id: string; total_seats: number; seats_available: number }>
      >`
        SELECT id, total_seats, seats_available
        FROM events
        WHERE id = ${id}::uuid AND deleted_at IS NULL
        FOR UPDATE
      `;

      const locked = lockedRows[0];
      if (!locked) {
        throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
      }

      let nextSeatsAvailable: number | undefined;
      if (input.totalSeats !== undefined) {
        const sold = locked.total_seats - locked.seats_available;
        if (input.totalSeats < sold) {
          throw new ConflictError(
            `Total seats cannot be reduced below ${sold} tickets already sold.`,
            'SEATS_BELOW_SOLD',
          );
        }
        nextSeatsAvailable = input.totalSeats - sold;
      }

      return tx.event.update({
        where: { id },
        data: {
          ...input,
          ...(nextSeatsAvailable !== undefined ? { seatsAvailable: nextSeatsAvailable } : {}),
        },
      });
    });
  }

  async softDelete(id: string, deletedAt: Date): Promise<void> {
    await this.prisma.event.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt },
    });
  }

  async addSeats(id: string, seats: number): Promise<EventRecord | null> {
    const result = await this.prisma.event.updateMany({
      where: { id, deletedAt: null },
      data: {
        totalSeats: { increment: seats },
        seatsAvailable: { increment: seats },
      },
    });

    if (result.count === 0) {
      return null;
    }

    return this.findById(id);
  }

  async search(query: EventSearchQuery): Promise<EventSearchResult> {
    const conditions: Prisma.EventWhereInput[] = [{ deletedAt: null }];

    if (!query.includePast) {
      conditions.push({ eventDate: { gt: query.now } });
    }
    if (query.q) {
      conditions.push({
        OR: [
          { name: { contains: query.q, mode: 'insensitive' } },
          { venue: { contains: query.q, mode: 'insensitive' } },
          { city: { contains: query.q, mode: 'insensitive' } },
        ],
      });
    }
    if (query.name) {
      conditions.push({ name: { contains: query.name, mode: 'insensitive' } });
    }
    if (query.venue) {
      conditions.push({ venue: { contains: query.venue, mode: 'insensitive' } });
    }
    if (query.city) {
      conditions.push({
        OR: [
          { city: { contains: query.city, mode: 'insensitive' } },
          { venue: { contains: query.city, mode: 'insensitive' } },
        ],
      });
    }
    if (query.category) {
      conditions.push({ category: query.category.toLowerCase() });
    }
    if (query.featured) {
      conditions.push({ isFeatured: true });
    }
    if (query.dateFrom) {
      conditions.push({ eventDate: { gte: query.dateFrom } });
    }
    if (query.dateTo) {
      conditions.push({ eventDate: { lte: query.dateTo } });
    }
    if (query.minPriceCents !== undefined) {
      conditions.push({ priceCents: { gte: query.minPriceCents } });
    }
    if (query.maxPriceCents !== undefined) {
      conditions.push({ priceCents: { lte: query.maxPriceCents } });
    }

    const where: Prisma.EventWhereInput = { AND: conditions };

    const sortMap: Record<EventSortOption, Prisma.EventOrderByWithRelationInput[]> = {
      date: [{ eventDate: 'asc' }, { id: 'asc' }],
      '-date': [{ eventDate: 'desc' }, { id: 'asc' }],
      price: [{ priceCents: 'asc' }, { eventDate: 'asc' }],
      '-price': [{ priceCents: 'desc' }, { eventDate: 'asc' }],
    };

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.event.findMany({
        where,
        orderBy: sortMap[query.sort],
        skip,
        take: query.limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return { items, total };
  }

  async listCities(now: Date): Promise<string[]> {
    const rows = await this.prisma.event.findMany({
      where: {
        deletedAt: null,
        eventDate: { gt: now },
        city: { not: '' },
      },
      distinct: ['city'],
      select: { city: true },
      orderBy: { city: 'asc' },
    });
    return rows.map((r) => r.city);
  }
}
