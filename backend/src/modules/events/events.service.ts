import type { Clock } from '../../domain/clock';
import { ConflictError, NotFoundError, ValidationError } from '../../domain/errors';
import type { EventCategory } from '../../domain/types';
import type { EventRecord, EventRepository, UpdateEventRepoInput } from './events.repository';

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

  async createEvent(adminId: string, input: CreateEventInput): Promise<PublicEvent> {
    if (input.eventDate.getTime() <= this.clock.now().getTime()) {
      throw new ValidationError('Event date must be in the future.', [
        { field: 'eventDate', message: 'Event date must be in the future' },
      ]);
    }

    const eventCode = input.eventCode.trim();
    const existing = await this.eventRepository.findByEventCode(eventCode);
    if (existing) {
      throw new ConflictError(
        `An event with code "${eventCode}" already exists.`,
        'EVENT_CODE_EXISTS',
      );
    }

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

    if (input.eventDate && input.eventDate.getTime() <= this.clock.now().getTime()) {
      throw new ValidationError('Event date must be in the future.', [
        { field: 'eventDate', message: 'Event date must be in the future' },
      ]);
    }

    if (input.eventCode !== undefined) {
      const normalizedCode = input.eventCode.trim();
      if (normalizedCode !== existing.eventCode) {
        const conflict = await this.eventRepository.findByEventCode(normalizedCode);
        if (conflict && conflict.id !== id) {
          throw new ConflictError(
            `An event with code "${normalizedCode}" already exists.`,
            'EVENT_CODE_EXISTS',
          );
        }
      }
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

    const repoInput: UpdateEventRepoInput = {
      ...(input.eventCode !== undefined ? { eventCode: input.eventCode.trim() } : {}),
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.venue !== undefined ? { venue: input.venue.trim() } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.eventDate !== undefined ? { eventDate: input.eventDate } : {}),
      ...(input.ticketPrice !== undefined ? { priceCents: toPriceCents(input.ticketPrice) } : {}),
      ...(input.totalSeats !== undefined ? { totalSeats: input.totalSeats } : {}),
    };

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
}
