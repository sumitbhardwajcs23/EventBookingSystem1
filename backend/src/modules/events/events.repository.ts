import type { EventCategory } from '../../domain/types';

export interface EventRecord {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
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
  venue: string;
  category: EventCategory;
  eventDate: Date;
  priceCents: number;
  totalSeats: number;
  seatsAvailable: number;
  createdBy: string;
}

export interface UpdateEventRepoInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  eventDate?: Date;
  priceCents?: number;
  totalSeats?: number;
}

export interface EventRepository {
  findById(id: string): Promise<EventRecord | null>;
  findByEventCode(eventCode: string): Promise<EventRecord | null>;
  create(input: CreateEventRepoInput): Promise<EventRecord>;
  update(id: string, input: UpdateEventRepoInput): Promise<EventRecord>;
  softDelete(id: string, deletedAt: Date): Promise<void>;
  addSeats(id: string, seats: number): Promise<EventRecord | null>;
}
