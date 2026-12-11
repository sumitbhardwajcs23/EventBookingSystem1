import type { Clock } from '../../domain/clock';
import type { BookingStatus, PaginatedResult } from '../../domain/types';
import type { BookingRepository } from './bookings.repository';

export interface PublicBooking {
  id: string;
  eventId: string;
  event: {
    name: string;
    venue: string;
    eventDate: string;
    eventCode: string;
  };
  tickets: number;
  unitPrice: number;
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

export class BookingService {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly clock: Clock,
  ) {}

  async bookTickets(_userId: string, _eventId: string, _tickets: number): Promise<PublicBooking> {
    throw new Error('Not implemented');
  }

  async getMyBookings(
    _userId: string,
    _input: GetMyBookingsInput,
  ): Promise<PaginatedResult<PublicBooking>> {
    throw new Error('Not implemented');
  }
}
