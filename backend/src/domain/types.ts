export type UserRole = 'USER' | 'ADMIN';

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export type BookingStatus = 'confirmed' | 'cancelled';

export interface AuthenticatedUser {
  userId: string;
  role: UserRole;
}

export interface PaginatedResult<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
