import type { Clock } from '../../domain/clock';
import type { EventCategory } from '../../domain/types';
import type { EventRepository } from './events.repository';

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

export class EventService {
  constructor(
    private readonly eventRepository: EventRepository,
    private readonly clock: Clock,
  ) {}

  async createEvent(_adminId: string, _input: CreateEventInput): Promise<PublicEvent> {
    throw new Error('Not implemented');
  }

  async getEventById(_id: string): Promise<PublicEvent> {
    throw new Error('Not implemented');
  }

  async updateEvent(_id: string, _input: UpdateEventInput): Promise<PublicEvent> {
    throw new Error('Not implemented');
  }

  async deleteEvent(_id: string): Promise<void> {
    throw new Error('Not implemented');
  }

  async addSeats(_id: string, _seats: number): Promise<PublicEvent> {
    throw new Error('Not implemented');
  }
}
