export interface BookingEventSummary {
  name: string;
  venue: string;
  eventDate: Date;
  eventCode: string;
  deletedAt: Date | null;
}

export interface BookingWithEventRecord {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPriceCents: number;
  totalPriceCents: number;
  status: 'CONFIRMED' | 'CANCELLED';
  bookedAt: Date;
  cancelledAt: Date | null;
  event: BookingEventSummary;
}

export interface BookingRepository {
  createBookingAtomic(input: {
    userId: string;
    eventId: string;
    tickets: number;
    now: Date;
  }): Promise<BookingWithEventRecord>;

  findByUser(input: {
    userId: string;
    status?: 'CONFIRMED' | 'CANCELLED';
    page: number;
    limit: number;
  }): Promise<{ items: BookingWithEventRecord[]; total: number }>;
}
