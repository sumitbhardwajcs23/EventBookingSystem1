import type { Clock } from '../../domain/clock';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../domain/errors';
import type { EventCategory, PaginatedResult, UserRole } from '../../domain/types';
import type {
  EventRecord,
  EventRepository,
  EventSearchQuery,
  EventSortOption,
  UpdateEventRepoInput,
} from './events.repository';

export interface PublicEvent {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  eventDate: string;
  ticketPrice: number;
  totalSeats: number;
  seatsAvailable: number;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  eventDate: Date;
  ticketPrice: number;
  totalSeats: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  eventDate?: Date;
  ticketPrice?: number;
  totalSeats?: number;
}

export interface ListEventsInput {
  page?: number;
  limit?: number;
  sort?: EventSortOption;
}

export interface SearchEventsInput extends ListEventsInput {
  q?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateFrom?: Date;
  dateTo?: Date;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
}

export function toPublicEvent(event: EventRecord): PublicEvent {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    eventDate: event.eventDate.toISOString(),
    ticketPrice: Number((event.priceCents / 100).toFixed(2)),
    totalSeats: event.totalSeats,
    seatsAvailable: event.seatsAvailable,
  };
}

function toPriceCents(ticketPrice: number): number {
  return Math.round(ticketPrice * 100);
}

export class EventService {
  constructor(
    private readonly eventRepository: EventRepository,
    private readonly clock: Clock,
  ) {}

  private ensureFutureDate(eventDate: Date): void {
    if (eventDate.getTime() <= this.clock.now().getTime()) {
      throw new ValidationError('Event date must be in the future.', [
        { field: 'eventDate', message: 'Event date must be in the future' },
      ]);
    }
  }

  private async ensureUniqueEventCode(eventCode: string, excludeEventId?: string): Promise<void> {
    const conflict = await this.eventRepository.findByEventCode(eventCode);
    if (conflict && conflict.id !== excludeEventId) {
      throw new ConflictError(
        `An event with code "${eventCode}" already exists.`,
        'EVENT_CODE_EXISTS',
      );
    }
  }

  async createEvent(adminId: string, input: CreateEventInput): Promise<PublicEvent> {
    this.ensureFutureDate(input.eventDate);

    const eventCode = input.eventCode.trim();
    await this.ensureUniqueEventCode(eventCode);

    const created = await this.eventRepository.create({
      eventCode,
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category,
      eventDate: input.eventDate,
      priceCents: toPriceCents(input.ticketPrice),
      totalSeats: input.totalSeats,
      seatsAvailable: input.totalSeats,
      createdBy: adminId,
    });

    return toPublicEvent(created);
  }

  async getEventById(id: string): Promise<PublicEvent> {
    const event = await this.eventRepository.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }
    return toPublicEvent(event);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<PublicEvent> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }

    if (input.eventDate) {
      this.ensureFutureDate(input.eventDate);
    }

    const normalizedCode = input.eventCode?.trim();
    if (normalizedCode !== undefined && normalizedCode !== existing.eventCode) {
      await this.ensureUniqueEventCode(normalizedCode, id);
    }

    if (input.totalSeats !== undefined) {
      const sold = existing.totalSeats - existing.seatsAvailable;
      if (input.totalSeats < sold) {
        throw new ConflictError(
          `Total seats cannot be reduced below ${sold} tickets already sold.`,
          'SEATS_BELOW_SOLD',
        );
      }
    }

    const repoInput: UpdateEventRepoInput = {};
    if (normalizedCode !== undefined) repoInput.eventCode = normalizedCode;
    if (input.name !== undefined) repoInput.name = input.name.trim();
    if (input.venue !== undefined) repoInput.venue = input.venue.trim();
    if (input.category !== undefined) repoInput.category = input.category;
    if (input.eventDate !== undefined) repoInput.eventDate = input.eventDate;
    if (input.ticketPrice !== undefined) repoInput.priceCents = toPriceCents(input.ticketPrice);
    if (input.totalSeats !== undefined) repoInput.totalSeats = input.totalSeats;

    const updated = await this.eventRepository.update(id, repoInput);
    return toPublicEvent(updated);
  }

  async deleteEvent(id: string): Promise<void> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }
    await this.eventRepository.softDelete(id, this.clock.now());
  }

  async addSeats(id: string, seats: number): Promise<PublicEvent> {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new ValidationError(
        'Seats must be a positive integer.',
        [{ field: 'seats', message: 'Seats must be an integer >= 1' }],
        'INVALID_SEAT_COUNT',
      );
    }

    const updated = await this.eventRepository.addSeats(id, seats);
    if (!updated) {
      throw new NotFoundError('Event not found.', 'EVENT_NOT_FOUND');
    }
    return toPublicEvent(updated);
  }

  async listUpcomingEvents(input: ListEventsInput): Promise<PaginatedResult<PublicEvent>> {
    return this.executeSearch(
      {
        page: input.page,
        limit: input.limit,
        sort: input.sort,
        includePast: false,
      },
      'USER',
    );
  }

  async searchEvents(
    input: SearchEventsInput,
    callerRole: UserRole,
  ): Promise<PaginatedResult<PublicEvent>> {
    return this.executeSearch(input, callerRole);
  }

  private async executeSearch(
    input: SearchEventsInput,
    callerRole: UserRole,
  ): Promise<PaginatedResult<PublicEvent>> {
    const includePast = Boolean(input.includePast);
    if (includePast && callerRole !== 'ADMIN') {
      throw new ForbiddenError('Only admins can include past events.', 'FORBIDDEN');
    }

    if (input.dateFrom && input.dateTo && input.dateFrom.getTime() > input.dateTo.getTime()) {
      throw new ValidationError('Invalid date range.', [
        { field: 'dateFrom', message: 'dateFrom must be before or equal to dateTo' },
      ]);
    }

    if (
      input.minPrice !== undefined &&
      input.maxPrice !== undefined &&
      input.minPrice > input.maxPrice
    ) {
      throw new ValidationError('Invalid price range.', [
        { field: 'minPrice', message: 'minPrice must be less than or equal to maxPrice' },
      ]);
    }

    const page = input.page ?? 1;
    const limit = Math.min(Math.max(input.limit ?? 12, 1), 50);
    const sort: EventSortOption = input.sort ?? 'date';

    const query: EventSearchQuery = {
      includePast,
      now: this.clock.now(),
      page,
      limit,
      sort,
      ...(input.q ? { q: input.q.trim() } : {}),
      ...(input.name ? { name: input.name.trim() } : {}),
      ...(input.venue ? { venue: input.venue.trim() } : {}),
      ...(input.category ? { category: input.category } : {}),
      ...(input.dateFrom ? { dateFrom: input.dateFrom } : {}),
      ...(input.dateTo ? { dateTo: input.dateTo } : {}),
      ...(input.minPrice !== undefined ? { minPriceCents: toPriceCents(input.minPrice) } : {}),
      ...(input.maxPrice !== undefined ? { maxPriceCents: toPriceCents(input.maxPrice) } : {}),
    };

    const result = await this.eventRepository.search(query);
    return {
      data: result.items.map(toPublicEvent),
      page,
      limit,
      total: result.total,
      totalPages: Math.ceil(result.total / limit),
    };
  }
}
