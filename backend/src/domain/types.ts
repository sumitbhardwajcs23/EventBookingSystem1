export type UserRole = 'USER' | 'ADMIN';

export const EVENT_CATEGORIES = [
  'concert',
  'sports',
  'theatre',
  'conference',
  'movies',
  'arts',
  'others',
] as const;

export type DefaultEventCategory = (typeof EVENT_CATEGORIES)[number];
export type EventCategory = string;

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
