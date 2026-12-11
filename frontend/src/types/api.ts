export type UserRole = 'USER' | 'ADMIN';

export type EventCategory = string;

export type EventSortOption = 'date' | '-date' | 'price' | '-price' | 'trending';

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

export interface CategoryItem {
  slug: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
}

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  address: string;
  city: string;
  category: EventCategory;
  organizer?: string;
  imageUrl: string | null;
  isFeatured: boolean;
  isDemo?: boolean;
  eventDate: string;
  ticketPrice: number;
  totalSeats: number;
  seatsAvailable: number;
  seatsSold?: number;
}

export interface PromotionItem {
  id: string;
  code: string;
  title: string;
  description: string;
  badgeText: string;
  discountLabel: string;
  minTickets: number;
  isDemo: boolean;
}

export interface NewsletterSubscribeResponse {
  id: string;
  email: string;
  subscribedAt: string;
  alreadySubscribed: boolean;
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

export interface AdminBookingItem {
  id: string;
  eventId: string;
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    city: string;
    eventDate: string;
  };
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

export interface AdminStats {
  totalEvents: number;
  upcomingEvents: number;
  totalBookings: number;
  confirmedBookings: number;
  totalTicketsSold: number;
  totalRevenue: number;
  categoryBreakdown: Array<{ category: string; eventCount: number }>;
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
