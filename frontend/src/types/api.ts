export type UserRole = 'USER' | 'ADMIN';

export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre';

export type EventSortOption = 'date' | '-date' | 'price' | '-price';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthSession {
  token: string;
  expiresIn: number;
  user: UserProfile;
}

export interface EventItem {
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

export interface BookingItem {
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

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}
